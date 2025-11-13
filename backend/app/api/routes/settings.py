import uuid
from typing import Any

from fastapi import APIRouter, HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import selectinload
from sqlmodel import func, select

from app.api.deps import CurrentUserFromToken, SessionDep
from app.models import (
    Message,
    Setting,
    SettingCreate,
    SettingPublic,
    SettingShare,
    SettingShareCreate,
    SettingSharePublic,
    SettingsPublic,
    SettingUpdate,
    User,
)

router = APIRouter(prefix="/settings", tags=["settings"])


def can_access_setting(
    session: SessionDep, setting: Setting, current_user: CurrentUserFromToken
) -> bool:
    """
    Check if current user can access a setting.
    User can access if:
    1. User is superuser
    2. User is the owner
    3. Setting is shared with the user
    """
    if current_user.is_superuser:
        return True
    if setting.owner_id == current_user.id:
        return True
    # Check if setting is shared with user
    statement = select(SettingShare).where(
        SettingShare.setting_id == setting.id,
        SettingShare.shared_with_user_id == current_user.id,
    )
    share = session.exec(statement).first()
    return share is not None


def can_modify_setting(setting: Setting, current_user: CurrentUserFromToken) -> bool:
    """
    Check if current user can modify a setting.
    Only owner can modify (not shared users, even if superuser can access all).
    """
    if current_user.is_superuser:
        return True
    return setting.owner_id == current_user.id


@router.get("/", response_model=SettingsPublic)
def read_settings(
    session: SessionDep,
    current_user: CurrentUserFromToken,
    skip: int = 0,
    limit: int = 100,
) -> Any:
    """
    Retrieve settings.
    Superusers can see all settings.
    Regular users can only see settings they own or that are shared with them.
    """
    if current_user.is_superuser:
        count_statement = select(func.count()).select_from(Setting)
        count = session.exec(count_statement).one()
        statement = (
            select(Setting)
            .options(
                selectinload(Setting.owner),
                selectinload(Setting.shares).selectinload(
                    SettingShare.shared_with_user
                ),
            )
            .offset(skip)
            .limit(limit)
        )
        settings = session.exec(statement).all()
    else:
        # Get shared setting IDs first
        shared_shares = session.exec(
            select(SettingShare.setting_id).where(
                SettingShare.shared_with_user_id == current_user.id
            )
        ).all()
        shared_setting_ids = list(shared_shares)

        # Build conditions: owned OR shared
        if shared_setting_ids:
            # Use OR condition: owner_id == current_user.id OR id in shared_setting_ids
            where_condition = or_(
                Setting.owner_id == current_user.id,
                Setting.id.in_(shared_setting_ids),  # type: ignore
            )
        else:
            # Only owned settings
            where_condition = Setting.owner_id == current_user.id

        count_statement = (
            select(func.count()).select_from(Setting).where(where_condition)
        )
        count = session.exec(count_statement).one()

        statement = (
            select(Setting)
            .options(
                selectinload(Setting.owner),
                selectinload(Setting.shares).selectinload(
                    SettingShare.shared_with_user
                ),
            )
            .where(where_condition)
            .offset(skip)
            .limit(limit)
        )
        settings = session.exec(statement).all()

    # Convert settings to SettingPublic with owner and shares information
    settings_public = []
    for setting in settings:
        # Build shares list - only include if user is owner or superuser
        shares_list = []
        if current_user.is_superuser or setting.owner_id == current_user.id:
            # User can see shares - include all shares
            for share in setting.shares:
                if share.shared_with_user:
                    share_dict = {
                        "id": share.id,
                        "setting_id": share.setting_id,
                        "shared_with_user_id": share.shared_with_user_id,
                        "shared_with_user": {
                            "id": share.shared_with_user.id,
                            "email": share.shared_with_user.email,
                            "full_name": share.shared_with_user.full_name,
                            "is_active": share.shared_with_user.is_active,
                            "is_superuser": share.shared_with_user.is_superuser,
                        },
                    }
                    shares_list.append(SettingSharePublic.model_validate(share_dict))

        setting_dict = {
            "id": setting.id,
            "key": setting.key,
            "value": setting.value,
            "owner_id": setting.owner_id,
            "owner": setting.owner.model_dump() if setting.owner else None,
            "shares": shares_list,
        }
        settings_public.append(SettingPublic.model_validate(setting_dict))

    return SettingsPublic(data=settings_public, count=count)


@router.get("/{id}", response_model=SettingPublic)
def read_setting(
    session: SessionDep, current_user: CurrentUserFromToken, id: uuid.UUID
) -> Any:
    """
    Get setting by ID.
    """
    statement = (
        select(Setting)
        .options(
            selectinload(Setting.owner),
            selectinload(Setting.shares).selectinload(SettingShare.shared_with_user),
        )
        .where(Setting.id == id)
    )
    setting = session.exec(statement).first()
    if not setting:
        raise HTTPException(status_code=404, detail="Setting not found")
    if not can_access_setting(session, setting, current_user):
        raise HTTPException(status_code=403, detail="Not enough permissions")

    # Build shares list - only include if user is owner or superuser
    shares_list = []
    if current_user.is_superuser or setting.owner_id == current_user.id:
        # User can see shares - include all shares
        for share in setting.shares:
            if share.shared_with_user:
                share_dict = {
                    "id": share.id,
                    "setting_id": share.setting_id,
                    "shared_with_user_id": share.shared_with_user_id,
                    "shared_with_user": {
                        "id": share.shared_with_user.id,
                        "email": share.shared_with_user.email,
                        "full_name": share.shared_with_user.full_name,
                        "is_active": share.shared_with_user.is_active,
                        "is_superuser": share.shared_with_user.is_superuser,
                    },
                }
                shares_list.append(SettingSharePublic.model_validate(share_dict))

    setting_dict = {
        "id": setting.id,
        "key": setting.key,
        "value": setting.value,
        "owner_id": setting.owner_id,
        "owner": setting.owner.model_dump() if setting.owner else None,
        "shares": shares_list,
    }
    return SettingPublic.model_validate(setting_dict)


@router.post("/", response_model=SettingPublic)
def create_setting(
    *,
    session: SessionDep,
    current_user: CurrentUserFromToken,
    setting_in: SettingCreate,
) -> Any:
    """
    Create new setting.
    The creator becomes the owner.
    """
    setting = Setting.model_validate(setting_in, update={"owner_id": current_user.id})
    session.add(setting)
    session.commit()
    session.refresh(setting)

    # Load owner and shares information
    statement = (
        select(Setting)
        .options(
            selectinload(Setting.owner),
            selectinload(Setting.shares).selectinload(SettingShare.shared_with_user),
        )
        .where(Setting.id == setting.id)
    )
    setting_with_data = session.exec(statement).first()
    if setting_with_data:
        # Build shares list
        shares_list = []
        for share in setting_with_data.shares:
            if share.shared_with_user:
                share_dict = {
                    "id": share.id,
                    "setting_id": share.setting_id,
                    "shared_with_user_id": share.shared_with_user_id,
                    "shared_with_user": {
                        "id": share.shared_with_user.id,
                        "email": share.shared_with_user.email,
                        "full_name": share.shared_with_user.full_name,
                        "is_active": share.shared_with_user.is_active,
                        "is_superuser": share.shared_with_user.is_superuser,
                    },
                }
                shares_list.append(SettingSharePublic.model_validate(share_dict))

        setting_dict = {
            "id": setting_with_data.id,
            "key": setting_with_data.key,
            "value": setting_with_data.value,
            "owner_id": setting_with_data.owner_id,
            "owner": setting_with_data.owner.model_dump()
            if setting_with_data.owner
            else None,
            "shares": shares_list,
        }
        return SettingPublic.model_validate(setting_dict)
    return setting


@router.put("/{id}", response_model=SettingPublic)
def update_setting(
    *,
    session: SessionDep,
    current_user: CurrentUserFromToken,
    id: uuid.UUID,
    setting_in: SettingUpdate,
) -> Any:
    """
    Update a setting.
    Only the owner can update (shared users can only read).
    """
    setting = session.get(Setting, id)
    if not setting:
        raise HTTPException(status_code=404, detail="Setting not found")
    if not can_modify_setting(setting, current_user):
        raise HTTPException(status_code=403, detail="Not enough permissions")
    update_dict = setting_in.model_dump(exclude_unset=True)
    setting.sqlmodel_update(update_dict)
    session.add(setting)
    session.commit()
    session.refresh(setting)

    # Load owner and shares information
    statement = (
        select(Setting)
        .options(
            selectinload(Setting.owner),
            selectinload(Setting.shares).selectinload(SettingShare.shared_with_user),
        )
        .where(Setting.id == id)
    )
    setting_with_data = session.exec(statement).first()
    if setting_with_data:
        # Build shares list - only include if user is owner or superuser
        shares_list = []
        if current_user.is_superuser or setting_with_data.owner_id == current_user.id:
            # User can see shares - include all shares
            for share in setting_with_data.shares:
                if share.shared_with_user:
                    share_dict = {
                        "id": share.id,
                        "setting_id": share.setting_id,
                        "shared_with_user_id": share.shared_with_user_id,
                        "shared_with_user": {
                            "id": share.shared_with_user.id,
                            "email": share.shared_with_user.email,
                            "full_name": share.shared_with_user.full_name,
                            "is_active": share.shared_with_user.is_active,
                            "is_superuser": share.shared_with_user.is_superuser,
                        },
                    }
                    shares_list.append(SettingSharePublic.model_validate(share_dict))

        setting_dict = {
            "id": setting_with_data.id,
            "key": setting_with_data.key,
            "value": setting_with_data.value,
            "owner_id": setting_with_data.owner_id,
            "owner": setting_with_data.owner.model_dump()
            if setting_with_data.owner
            else None,
            "shares": shares_list,
        }
        return SettingPublic.model_validate(setting_dict)
    return setting


@router.delete("/{id}")
def delete_setting(
    session: SessionDep, current_user: CurrentUserFromToken, id: uuid.UUID
) -> Message:
    """
    Delete a setting.
    Only the owner can delete.
    """
    setting = session.get(Setting, id)
    if not setting:
        raise HTTPException(status_code=404, detail="Setting not found")
    if not can_modify_setting(setting, current_user):
        raise HTTPException(status_code=403, detail="Not enough permissions")
    session.delete(setting)
    session.commit()
    return Message(message="Setting deleted successfully")


@router.post("/{id}/share", response_model=Message)
def share_setting(
    *,
    session: SessionDep,
    current_user: CurrentUserFromToken,
    id: uuid.UUID,
    share_in: SettingShareCreate,
) -> Message:
    """
    Share a setting with another user by username.
    Only the owner can share.
    """
    setting = session.get(Setting, id)
    if not setting:
        raise HTTPException(status_code=404, detail="Setting not found")
    if not can_modify_setting(setting, current_user):
        raise HTTPException(status_code=403, detail="Not enough permissions")

    # Find user by email (username)
    # Assuming username is the email
    user_statement = select(User).where(User.email == share_in.username)
    shared_user = session.exec(user_statement).first()
    if not shared_user:
        raise HTTPException(status_code=404, detail="User not found")

    if shared_user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot share with yourself")

    # Check if already shared
    existing_share = session.exec(
        select(SettingShare).where(
            SettingShare.setting_id == id,
            SettingShare.shared_with_user_id == shared_user.id,
        )
    ).first()

    if existing_share:
        raise HTTPException(
            status_code=400, detail="Setting already shared with this user"
        )

    # Create share
    share = SettingShare(
        setting_id=id,
        shared_with_user_id=shared_user.id,
    )
    session.add(share)
    session.commit()
    return Message(message="Setting shared successfully")


@router.delete("/{id}/share/{user_id}")
def unshare_setting(
    session: SessionDep,
    current_user: CurrentUserFromToken,
    id: uuid.UUID,
    user_id: uuid.UUID,
) -> Message:
    """
    Unshare a setting with a user.
    Only the owner can unshare.
    """
    setting = session.get(Setting, id)
    if not setting:
        raise HTTPException(status_code=404, detail="Setting not found")
    if not can_modify_setting(setting, current_user):
        raise HTTPException(status_code=403, detail="Not enough permissions")

    # Find share
    share_statement = select(SettingShare).where(
        SettingShare.setting_id == id,
        SettingShare.shared_with_user_id == user_id,
    )
    share = session.exec(share_statement).first()
    if not share:
        raise HTTPException(status_code=404, detail="Share not found")

    session.delete(share)
    session.commit()
    return Message(message="Setting unshared successfully")


@router.get("/{id}/shares")
def get_setting_shares(
    session: SessionDep, current_user: CurrentUserFromToken, id: uuid.UUID
) -> Any:
    """
    Get all users a setting is shared with.
    Only the owner can see shares.
    """
    setting = session.get(Setting, id)
    if not setting:
        raise HTTPException(status_code=404, detail="Setting not found")
    if not can_modify_setting(setting, current_user):
        raise HTTPException(status_code=403, detail="Not enough permissions")

    shares_statement = select(SettingShare).where(SettingShare.setting_id == id)
    shares = session.exec(shares_statement).all()
    # Return list of shares with user information
    result = []
    for share in shares:
        user = session.get(User, share.shared_with_user_id)
        if user:
            result.append(
                {
                    "id": share.id,
                    "setting_id": share.setting_id,
                    "shared_with_user_id": share.shared_with_user_id,
                    "shared_with_user": {
                        "id": user.id,
                        "email": user.email,
                        "full_name": user.full_name,
                        "is_active": user.is_active,
                        "is_superuser": user.is_superuser,
                    },
                }
            )
    return result

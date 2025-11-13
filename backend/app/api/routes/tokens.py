import secrets
import uuid
from typing import Any

from fastapi import APIRouter, HTTPException
from sqlmodel import func, select

from app.api.deps import CurrentUser, SessionDep
from app.models import (
    Message,
    UserToken,
    UserTokenCreate,
    UserTokenPublic,
    UserTokensPublic,
    UserTokenUpdate,
)

router = APIRouter(prefix="/tokens", tags=["tokens"])


def generate_token() -> str:
    """Generate a secure random token."""
    return secrets.token_urlsafe(32)


@router.get("/", response_model=UserTokensPublic)
def read_tokens(
    session: SessionDep, current_user: CurrentUser, skip: int = 0, limit: int = 100
) -> Any:
    """
    Retrieve user's tokens.
    Users can only see their own tokens.
    """
    count_statement = (
        select(func.count())
        .select_from(UserToken)
        .where(UserToken.user_id == current_user.id)
    )
    count = session.exec(count_statement).one()

    statement = (
        select(UserToken)
        .where(UserToken.user_id == current_user.id)
        .offset(skip)
        .limit(limit)
        .order_by(UserToken.created_at.desc())
    )
    tokens = session.exec(statement).all()

    tokens_public = []
    for token in tokens:
        token_dict = {
            "id": token.id,
            "user_id": token.user_id,
            "name": token.name,
            "description": token.description,
            "token": None,  # Don't show token in list
            "created_at": token.created_at,
            "last_used_at": token.last_used_at,
            "expires_at": token.expires_at,
            "is_active": token.is_active,
        }
        tokens_public.append(UserTokenPublic.model_validate(token_dict))

    return UserTokensPublic(data=tokens_public, count=count)


@router.get("/{id}", response_model=UserTokenPublic)
def read_token(session: SessionDep, current_user: CurrentUser, id: uuid.UUID) -> Any:
    """
    Get token by ID.
    Users can only access their own tokens.
    """
    token = session.get(UserToken, id)
    if not token:
        raise HTTPException(status_code=404, detail="Token not found")
    if token.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")

    token_dict = {
        "id": token.id,
        "user_id": token.user_id,
        "name": token.name,
        "description": token.description,
        "token": None,  # Don't show token after creation
        "created_at": token.created_at,
        "last_used_at": token.last_used_at,
        "expires_at": token.expires_at,
        "is_active": token.is_active,
    }
    return UserTokenPublic.model_validate(token_dict)


@router.post("/", response_model=UserTokenPublic)
def create_token(
    *, session: SessionDep, current_user: CurrentUser, token_in: UserTokenCreate
) -> Any:
    """
    Create new token.
    The token is generated automatically and only shown once.
    """
    token_value = generate_token()
    token = UserToken.model_validate(
        token_in, update={"user_id": current_user.id, "token": token_value}
    )
    session.add(token)
    session.commit()
    session.refresh(token)

    # Return token with the actual token value (only time it's shown)
    token_dict = {
        "id": token.id,
        "user_id": token.user_id,
        "name": token.name,
        "description": token.description,
        "token": token.token,  # Show token only on creation
        "created_at": token.created_at,
        "last_used_at": token.last_used_at,
        "expires_at": token.expires_at,
        "is_active": token.is_active,
    }
    return UserTokenPublic.model_validate(token_dict)


@router.put("/{id}", response_model=UserTokenPublic)
def update_token(
    *,
    session: SessionDep,
    current_user: CurrentUser,
    id: uuid.UUID,
    token_in: UserTokenUpdate,
) -> Any:
    """
    Update a token.
    Users can only update their own tokens.
    """
    token = session.get(UserToken, id)
    if not token:
        raise HTTPException(status_code=404, detail="Token not found")
    if token.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")

    update_dict = token_in.model_dump(exclude_unset=True)
    token.sqlmodel_update(update_dict)
    session.add(token)
    session.commit()
    session.refresh(token)

    token_dict = {
        "id": token.id,
        "user_id": token.user_id,
        "name": token.name,
        "description": token.description,
        "token": None,  # Don't show token after creation
        "created_at": token.created_at,
        "last_used_at": token.last_used_at,
        "expires_at": token.expires_at,
        "is_active": token.is_active,
    }
    return UserTokenPublic.model_validate(token_dict)


@router.delete("/{id}")
def delete_token(
    session: SessionDep, current_user: CurrentUser, id: uuid.UUID
) -> Message:
    """
    Delete a token.
    Users can only delete their own tokens.
    """
    token = session.get(UserToken, id)
    if not token:
        raise HTTPException(status_code=404, detail="Token not found")
    if token.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")

    session.delete(token)
    session.commit()
    return Message(message="Token deleted successfully")


@router.post("/{id}/revoke", response_model=UserTokenPublic)
def revoke_token(session: SessionDep, current_user: CurrentUser, id: uuid.UUID) -> Any:
    """
    Revoke a token (set is_active to False).
    Users can only revoke their own tokens.
    """
    token = session.get(UserToken, id)
    if not token:
        raise HTTPException(status_code=404, detail="Token not found")
    if token.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")

    token.is_active = False
    session.add(token)
    session.commit()
    session.refresh(token)

    token_dict = {
        "id": token.id,
        "user_id": token.user_id,
        "name": token.name,
        "description": token.description,
        "token": None,
        "created_at": token.created_at,
        "last_used_at": token.last_used_at,
        "expires_at": token.expires_at,
        "is_active": token.is_active,
    }
    return UserTokenPublic.model_validate(token_dict)


@router.post("/{id}/activate", response_model=UserTokenPublic)
def activate_token(
    session: SessionDep, current_user: CurrentUser, id: uuid.UUID
) -> Any:
    """
    Activate a token (set is_active to True).
    Users can only activate their own tokens.
    """
    token = session.get(UserToken, id)
    if not token:
        raise HTTPException(status_code=404, detail="Token not found")
    if token.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not enough permissions")

    token.is_active = True
    session.add(token)
    session.commit()
    session.refresh(token)

    token_dict = {
        "id": token.id,
        "user_id": token.user_id,
        "name": token.name,
        "description": token.description,
        "token": None,
        "created_at": token.created_at,
        "last_used_at": token.last_used_at,
        "expires_at": token.expires_at,
        "is_active": token.is_active,
    }
    return UserTokenPublic.model_validate(token_dict)

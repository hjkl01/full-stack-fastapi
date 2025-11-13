import uuid
from datetime import datetime

from pydantic import EmailStr
from sqlmodel import Field, Relationship, SQLModel


# Shared properties
class UserBase(SQLModel):
    email: EmailStr = Field(unique=True, index=True, max_length=255)
    is_active: bool = True
    is_superuser: bool = False
    full_name: str | None = Field(default=None, max_length=255)


# Properties to receive via API on creation
class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=128)


class UserRegister(SQLModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=255)


# Properties to receive via API on update, all are optional
class UserUpdate(UserBase):
    email: EmailStr | None = Field(default=None, max_length=255)  # type: ignore
    password: str | None = Field(default=None, min_length=8, max_length=128)


class UserUpdateMe(SQLModel):
    full_name: str | None = Field(default=None, max_length=255)
    email: EmailStr | None = Field(default=None, max_length=255)


class UpdatePassword(SQLModel):
    current_password: str = Field(min_length=8, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


# Database model, database table inferred from class name
class User(UserBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    hashed_password: str
    items: list["Item"] = Relationship(back_populates="owner", cascade_delete=True)
    settings: list["Setting"] = Relationship(
        back_populates="owner", cascade_delete=True
    )
    shared_settings: list["SettingShare"] = Relationship(
        back_populates="shared_with_user", cascade_delete=True
    )
    tokens: list["UserToken"] = Relationship(back_populates="user", cascade_delete=True)


# Properties to return via API, id is always required
class UserPublic(UserBase):
    id: uuid.UUID


class UsersPublic(SQLModel):
    data: list[UserPublic]
    count: int


# Shared properties
class ItemBase(SQLModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=255)


# Properties to receive on item creation
class ItemCreate(ItemBase):
    pass


# Properties to receive on item update
class ItemUpdate(ItemBase):
    title: str | None = Field(default=None, min_length=1, max_length=255)  # type: ignore


# Database model, database table inferred from class name
class Item(ItemBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    owner: User | None = Relationship(back_populates="items")


# Properties to return via API, id is always required
class ItemPublic(ItemBase):
    id: uuid.UUID
    owner_id: uuid.UUID


class ItemsPublic(SQLModel):
    data: list[ItemPublic]
    count: int


# Shared properties
class SettingBase(SQLModel):
    key: str = Field(min_length=1, max_length=255)
    value: str = Field(max_length=255)


# Properties to receive on setting creation
class SettingCreate(SettingBase):
    pass


# Properties to receive on setting update
class SettingUpdate(SettingBase):
    key: str | None = Field(default=None, min_length=1, max_length=255)  # type: ignore
    value: str | None = Field(default=None, max_length=255)  # type: ignore


# Database model, database table inferred from class name
class Setting(SettingBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    owner_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    owner: User | None = Relationship(back_populates="settings")
    shares: list["SettingShare"] = Relationship(
        back_populates="setting", cascade_delete=True
    )


# Properties to return via API, id is always required
class SettingPublic(SettingBase):
    id: uuid.UUID
    owner_id: uuid.UUID
    owner: UserPublic | None = None
    shares: list["SettingSharePublic"] = []


class SettingsPublic(SQLModel):
    data: list[SettingPublic]
    count: int


# SettingShare model for sharing settings with users
class SettingShare(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    setting_id: uuid.UUID = Field(
        foreign_key="setting.id", nullable=False, ondelete="CASCADE"
    )
    shared_with_user_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    setting: "Setting" = Relationship(back_populates="shares")
    shared_with_user: User = Relationship(back_populates="shared_settings")


# Properties for sharing a setting
class SettingShareCreate(SQLModel):
    username: str = Field(max_length=255)


class SettingSharePublic(SQLModel):
    id: uuid.UUID
    setting_id: uuid.UUID
    shared_with_user_id: uuid.UUID
    shared_with_user: UserPublic


# Generic message
class Message(SQLModel):
    message: str


# JSON payload containing access token
class Token(SQLModel):
    access_token: str
    token_type: str = "bearer"


# Contents of JWT token
class TokenPayload(SQLModel):
    sub: str | None = None


class NewPassword(SQLModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)


# UserToken model for API token management
class UserTokenBase(SQLModel):
    name: str = Field(min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=500)


class UserTokenCreate(UserTokenBase):
    pass


class UserTokenUpdate(SQLModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=500)


# Database model
class UserToken(UserTokenBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(
        foreign_key="user.id", nullable=False, ondelete="CASCADE"
    )
    token: str = Field(unique=True, index=True, max_length=255)
    created_at: datetime = Field(default_factory=datetime.now)
    last_used_at: datetime | None = None
    expires_at: datetime | None = None
    is_active: bool = True
    user: User | None = Relationship(back_populates="tokens")


# Properties to return via API
class UserTokenPublic(UserTokenBase):
    id: uuid.UUID
    user_id: uuid.UUID
    token: str | None = None  # Only show token on creation
    created_at: datetime
    last_used_at: datetime | None = None
    expires_at: datetime | None = None
    is_active: bool


class UserTokensPublic(SQLModel):
    data: list[UserTokenPublic]
    count: int

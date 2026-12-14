from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr

class UserBase(BaseModel):
    email: EmailStr
    full_name: str

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: int
    email: str
    full_name: str
    is_admin: bool = False

class TokenData(BaseModel):
    email: Optional[str] = None
    user_id: Optional[int] = None

class UserProfileBase(BaseModel):
    career_goal: Optional[str] = "Software Development Engineer"
    target_role: Optional[str] = "Full Stack Developer"
    experience_level: Optional[str] = "Entry Level / Fresher"
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    bio: Optional[str] = None

class UserProfileUpdate(UserProfileBase):
    pass

class UserProfileResponse(UserProfileBase):
    id: int
    user_id: int
    updated_at: datetime

    class Config:
        from_attributes = True

class UserResponse(UserBase):
    id: int
    is_active: bool
    is_admin: bool = False
    created_at: datetime
    profile: Optional[UserProfileResponse] = None

    class Config:
        from_attributes = True

"""
SeMarket — schemas/user.py
Pydantic schemas for user auth
"""

from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional


class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    full_name: Optional[str] = Field(None, max_length=100)
    password: str = Field(..., min_length=6, max_length=100)
    role: str = Field(..., pattern="^(petani|umkm)$")


class UserLogin(BaseModel):
    username: str
    password: str
    role: Optional[str] = None  # Optional role hint from frontend tab


class UserResponse(BaseModel):
    id: int
    username: str
    full_name: Optional[str] = None
    role: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

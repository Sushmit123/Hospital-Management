from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserBase(BaseModel):
    full_name: str
    email: EmailStr
    phone: Optional[str] = None
    role: str = "NURSE"


class UserCreate(UserBase):
    password: str = Field(..., min_length=6)
    employee_code: Optional[str] = None
    gender: Optional[str] = None
    joining_date: Optional[datetime] = None
    shift: Optional[str] = None
    address: Optional[str] = None
    is_active: bool = True


class UserOut(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_code: Optional[str] = None
    role: str
    is_active: bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    employee_code: Optional[str] = None
    gender: Optional[str] = None
    shift: Optional[str] = None
    address: Optional[str] = None
    is_active: Optional[bool] = None

import uuid
from enum import Enum

from sqlalchemy import Boolean, Column, DateTime, Enum as SAEnum, String, Text, func
from sqlalchemy.orm import relationship

from app.db.database import Base


class Role(str, Enum):
    ADMIN = "ADMIN"
    NURSE = "NURSE"


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    full_name = Column(String(200), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(SAEnum(Role), nullable=False, default=Role.NURSE)
    phone = Column(String(50), nullable=True)
    employee_code = Column(String(100), unique=True, nullable=True, index=True)
    is_active = Column(Boolean, default=True, nullable=False)
    gender = Column(String(20), nullable=True)
    joining_date = Column(DateTime(timezone=True), nullable=True)
    shift = Column(String(50), nullable=True)
    address = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    patients = relationship("Patient", back_populates="assigned_nurse")
    reports = relationship("PatientReport", back_populates="uploaded_by_user")
    vitals = relationship("PatientVital", back_populates="nurse")
    audits = relationship("AuditLog", back_populates="user")

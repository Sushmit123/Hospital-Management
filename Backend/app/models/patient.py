import uuid
from enum import Enum

from sqlalchemy import Boolean, Column, DateTime, Enum as SAEnum, ForeignKey, String, Text, func
from sqlalchemy.orm import relationship

from app.db.database import Base


class PatientStatus(str, Enum):
    ADMITTED = "ADMITTED"
    SERIOUS = "SERIOUS"
    STABLE = "STABLE"
    DISCHARGED = "DISCHARGED"


class Patient(Base):
    __tablename__ = "patients"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    patient_code = Column(String(100), unique=True, nullable=False, index=True)
    full_name = Column(String(200), nullable=False, index=True)
    date_of_birth = Column(DateTime(timezone=True), nullable=True)
    gender = Column(String(20), nullable=True)
    blood_group = Column(String(10), nullable=True)
    phone = Column(String(50), nullable=True)
    address = Column(Text, nullable=True)
    emergency_contact_name = Column(String(200), nullable=True)
    emergency_contact_number = Column(String(50), nullable=True)
    admission_date = Column(DateTime(timezone=True), nullable=True)
    diagnosis = Column(Text, nullable=True)
    ward = Column(String(100), nullable=True)
    bed_number = Column(String(50), nullable=True)
    assigned_nurse_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    status = Column(SAEnum(PatientStatus), nullable=False, default=PatientStatus.ADMITTED)
    medical_history = Column(Text, nullable=True)
    is_deleted = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    assigned_nurse = relationship("User", back_populates="patients")
    vitals = relationship("PatientVital", back_populates="patient", cascade="all, delete-orphan")
    reports = relationship("PatientReport", back_populates="patient", cascade="all, delete-orphan")
    medicines = relationship("Medicine", back_populates="patient", cascade="all, delete-orphan")

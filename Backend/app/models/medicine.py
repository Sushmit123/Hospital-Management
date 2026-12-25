import uuid
from enum import Enum

from sqlalchemy import Boolean, Column, DateTime, Enum as SAEnum, ForeignKey, String, Text, func
from sqlalchemy.orm import relationship

from app.db.database import Base


class MedicineStatus(str, Enum):
    PENDING = "PENDING"
    GIVEN = "GIVEN"
    MISSED = "MISSED"


class Medicine(Base):
    __tablename__ = "medicines"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    patient_id = Column(String(36), ForeignKey("patients.id"), nullable=False, index=True)
    medicine_name = Column(String(200), nullable=False)
    dosage = Column(String(100), nullable=True)
    frequency = Column(String(100), nullable=True)
    instructions = Column(Text, nullable=True)
    start_date = Column(DateTime(timezone=True), nullable=True)
    end_date = Column(DateTime(timezone=True), nullable=True)
    created_by = Column(String(36), ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    patient = relationship("Patient", back_populates="medicines")
    schedules = relationship("MedicineSchedule", back_populates="medicine", cascade="all, delete-orphan")


class MedicineSchedule(Base):
    __tablename__ = "medicine_schedules"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    medicine_id = Column(String(36), ForeignKey("medicines.id"), nullable=False, index=True)
    scheduled_time = Column(DateTime(timezone=True), nullable=False, index=True)
    status = Column(SAEnum(MedicineStatus), nullable=False, default=MedicineStatus.PENDING)
    administered_by = Column(String(36), ForeignKey("users.id"), nullable=True)
    administered_at = Column(DateTime(timezone=True), nullable=True)
    remarks = Column(Text, nullable=True)

    medicine = relationship("Medicine", back_populates="schedules")

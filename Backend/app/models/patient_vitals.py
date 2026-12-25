import uuid
from datetime import datetime

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import relationship

from app.db.database import Base


class PatientVital(Base):
    __tablename__ = "patient_vitals"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    patient_id = Column(String(36), ForeignKey("patients.id"), nullable=False, index=True)
    nurse_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    heart_rate = Column(Integer, nullable=False)
    spo2 = Column(Integer, nullable=False)
    systolic_bp = Column(Integer, nullable=False)
    diastolic_bp = Column(Integer, nullable=False)
    measured_at = Column(DateTime(timezone=True), nullable=False, index=True)
    remarks = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    patient = relationship("Patient", back_populates="vitals")
    nurse = relationship("User", back_populates="vitals")

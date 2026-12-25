import uuid
from enum import Enum

from sqlalchemy import Column, DateTime, Enum as SAEnum, ForeignKey, String, Text, func
from sqlalchemy.orm import relationship

from app.db.database import Base


class ReportType(str, Enum):
    XRAY = "XRAY"
    PRESCRIPTION = "PRESCRIPTION"
    LAB_REPORT = "LAB_REPORT"
    OTHER = "OTHER"


class PatientReport(Base):
    __tablename__ = "patient_reports"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    patient_id = Column(String(36), ForeignKey("patients.id"), nullable=False, index=True)
    uploaded_by = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    report_title = Column(String(200), nullable=False)
    report_type = Column(SAEnum(ReportType), nullable=False, default=ReportType.OTHER)
    description = Column(Text, nullable=True)
    file_path = Column(String(500), nullable=False)
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    patient = relationship("Patient", back_populates="reports")
    uploaded_by_user = relationship("User", back_populates="reports")

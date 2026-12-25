from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class PatientBase(BaseModel):
    patient_code: str = Field(..., min_length=3)
    full_name: str
    date_of_birth: Optional[datetime] = None
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_number: Optional[str] = None
    admission_date: Optional[datetime] = None
    diagnosis: Optional[str] = None
    ward: Optional[str] = None
    bed_number: Optional[str] = None
    assigned_nurse_id: Optional[str] = None
    status: str = "ADMITTED"
    medical_history: Optional[str] = None


class PatientCreate(PatientBase):
    pass


class PatientUpdate(PatientBase):
    patient_code: Optional[str] = None
    full_name: Optional[str] = None


class PatientOut(PatientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    is_deleted: bool = False
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

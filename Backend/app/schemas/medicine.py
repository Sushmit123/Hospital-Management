from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class MedicineCreate(BaseModel):
    medicine_name: str = Field(..., min_length=2)
    dosage: Optional[str] = None
    frequency: Optional[str] = None
    instructions: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    is_active: bool = True


class MedicineOut(MedicineCreate):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    created_by: str
    created_at: Optional[datetime] = None


class MedicineScheduleCreate(BaseModel):
    scheduled_time: datetime
    remarks: Optional[str] = None


class MedicineScheduleOut(MedicineScheduleCreate):
    model_config = ConfigDict(from_attributes=True)
    id: str
    medicine_id: str
    status: str
    administered_by: Optional[str] = None
    administered_at: Optional[datetime] = None

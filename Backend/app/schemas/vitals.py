from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class VitalCreate(BaseModel):
    heart_rate: int = Field(..., gt=0)
    spo2: int = Field(..., ge=0)
    systolic_bp: int = Field(..., gt=0)
    diastolic_bp: int = Field(..., gt=0)
    measured_at: datetime
    remarks: Optional[str] = None


class VitalOut(VitalCreate):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    nurse_id: str
    created_at: Optional[datetime] = None

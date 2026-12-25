from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class ReportCreate(BaseModel):
    report_title: str
    report_type: str = "OTHER"
    description: Optional[str] = None


class ReportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    patient_id: str
    uploaded_by: str
    report_title: str
    report_type: str
    description: Optional[str] = None
    file_path: str
    uploaded_at: Optional[datetime] = None

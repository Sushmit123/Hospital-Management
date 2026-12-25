import os
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_active_user
from app.db.database import get_db
from app.models.patient import Patient
from app.models.patient_reports import PatientReport, ReportType
from app.models.user import Role, User
from app.schemas.report import ReportOut
from app.utils.file_storage import save_upload

router = APIRouter(prefix="/api/v1")


def ensure_access(db: Session, patient_id: str, current_user: User):
    patient = db.query(Patient).filter(Patient.id == patient_id, Patient.is_deleted.is_(False)).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    if current_user.role == Role.ADMIN:
        return patient
    if patient.assigned_nurse_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    return patient


@router.post("/patients/{patient_id}/reports", response_model=dict)
async def upload_report(
    patient_id: str,
    report_title: str = Form(...),
    report_type: str = Form("OTHER"),
    description: str | None = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    patient = ensure_access(db, patient_id, current_user)
    relative_path = save_upload(file, f"patient_{patient_id}")
    report = PatientReport(
        patient_id=patient.id,
        uploaded_by=current_user.id,
        report_title=report_title,
        report_type=ReportType(report_type.upper()),
        description=description,
        file_path=relative_path,
    )
    db.add(report)
    db.commit(); db.refresh(report)
    return {"message": "Report uploaded successfully", "report": ReportOut.model_validate(report).model_dump()}


@router.get("/patients/{patient_id}/reports", response_model=list[ReportOut])
def list_reports(patient_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    patient = ensure_access(db, patient_id, current_user)
    return db.query(PatientReport).filter(PatientReport.patient_id == patient_id).order_by(PatientReport.uploaded_at.desc()).all()


@router.get("/reports/{report_id}", response_model=ReportOut)
def get_report(report_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    report = db.query(PatientReport).filter(PatientReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    ensure_access(db, report.patient_id, current_user)
    return report


@router.delete("/reports/{report_id}")
def delete_report(report_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    report = db.query(PatientReport).filter(PatientReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    ensure_access(db, report.patient_id, current_user)
    path = Path(report.file_path)
    if path.exists():
        path.unlink()
    db.delete(report)
    db.commit()
    return {"message": "Report deleted successfully"}

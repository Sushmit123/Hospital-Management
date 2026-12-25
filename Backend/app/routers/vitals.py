from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_active_user
from app.db.database import get_db
from app.models.medicine import Medicine, MedicineSchedule, MedicineStatus
from app.models.patient import Patient
from app.models.patient_reports import PatientReport
from app.models.patient_vitals import PatientVital
from app.models.user import Role, User
from app.schemas.vitals import VitalCreate, VitalOut

router = APIRouter(prefix="/api/v1")


def ensure_can_access_patient(db: Session, patient_id: str, current_user: User):
    patient = db.query(Patient).filter(Patient.id == patient_id, Patient.is_deleted.is_(False)).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    if current_user.role == Role.ADMIN:
        return patient
    if patient.assigned_nurse_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied to this patient")
    return patient


@router.post("/patients/{patient_id}/vitals", response_model=VitalOut)
def create_vital(
    patient_id: str,
    payload: VitalCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    if current_user.role not in {Role.ADMIN, Role.NURSE}:
        raise HTTPException(status_code=403, detail="Permission denied")
    patient = ensure_can_access_patient(db, patient_id, current_user)
    vital = PatientVital(
        patient_id=patient.id,
        nurse_id=current_user.id,
        heart_rate=payload.heart_rate,
        spo2=payload.spo2,
        systolic_bp=payload.systolic_bp,
        diastolic_bp=payload.diastolic_bp,
        measured_at=payload.measured_at,
        remarks=payload.remarks,
    )
    db.add(vital)
    db.commit(); db.refresh(vital)
    return vital


@router.get("/patients/{patient_id}/vitals", response_model=list[VitalOut])
def list_vitals(
    patient_id: str,
    from_date: str | None = None,
    to_date: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    if current_user.role not in {Role.ADMIN, Role.NURSE}:
        raise HTTPException(status_code=403, detail="Permission denied")
    patient = ensure_can_access_patient(db, patient_id, current_user)
    query = db.query(PatientVital).filter(PatientVital.patient_id == patient_id)
    if from_date:
        query = query.filter(PatientVital.measured_at >= datetime.fromisoformat(from_date))
    if to_date:
        query = query.filter(PatientVital.measured_at <= datetime.fromisoformat(to_date))
    return query.order_by(PatientVital.measured_at.desc()).all()


@router.get("/patients/{patient_id}/vitals/latest", response_model=VitalOut | None)
def latest_vital(patient_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if current_user.role not in {Role.ADMIN, Role.NURSE}:
        raise HTTPException(status_code=403, detail="Permission denied")
    patient = ensure_can_access_patient(db, patient_id, current_user)
    vital = db.query(PatientVital).filter(PatientVital.patient_id == patient_id).order_by(PatientVital.measured_at.desc()).first()
    return vital


@router.get("/patients/{patient_id}/full-report")
def full_report(
    patient_id: str,
    from_date: str | None = None,
    to_date: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    if current_user.role not in {Role.ADMIN, Role.NURSE}:
        raise HTTPException(status_code=403, detail="Permission denied")
    patient = ensure_can_access_patient(db, patient_id, current_user)
    vitals_query = db.query(PatientVital).filter(PatientVital.patient_id == patient_id)
    if from_date:
        vitals_query = vitals_query.filter(PatientVital.measured_at >= datetime.fromisoformat(from_date))
    if to_date:
        vitals_query = vitals_query.filter(PatientVital.measured_at <= datetime.fromisoformat(to_date))
    medicines = db.query(Medicine).filter(Medicine.patient_id == patient_id).all()
    schedules = db.query(MedicineSchedule).join(Medicine).filter(Medicine.patient_id == patient_id).all()
    reports = db.query(PatientReport).filter(PatientReport.patient_id == patient_id).all()
    return {
        "patient": {
            "id": patient.id,
            "patient_code": patient.patient_code,
            "full_name": patient.full_name,
            "status": patient.status.value,
            "ward": patient.ward,
            "bed_number": patient.bed_number,
            "assigned_nurse": patient.assigned_nurse.full_name if patient.assigned_nurse else None,
        },
        "vital_history": [
            {
                "id": v.id,
                "heart_rate": v.heart_rate,
                "spo2": v.spo2,
                "systolic_bp": v.systolic_bp,
                "diastolic_bp": v.diastolic_bp,
                "measured_at": v.measured_at,
                "remarks": v.remarks,
            }
            for v in vitals_query.order_by(PatientVital.measured_at.desc()).all()
        ],
        "medicine_details": [
            {
                "id": med.id,
                "medicine_name": med.medicine_name,
                "dosage": med.dosage,
                "frequency": med.frequency,
                "instructions": med.instructions,
                "start_date": med.start_date,
                "end_date": med.end_date,
                "status": "ACTIVE" if med.is_active else "INACTIVE",
            }
            for med in medicines
        ],
        "medicine_administration_history": [
            {
                "id": sched.id,
                "scheduled_time": sched.scheduled_time,
                "status": sched.status.value,
                "administered_by": sched.administered_by,
                "administered_at": sched.administered_at,
                "remarks": sched.remarks,
            }
            for sched in schedules
        ],
        "uploaded_reports": [
            {
                "id": report.id,
                "report_title": report.report_title,
                "report_type": report.report_type.value,
                "file_path": report.file_path,
                "uploaded_at": report.uploaded_at,
            }
            for report in reports
        ],
        "last_updated_date": patient.updated_at,
    }

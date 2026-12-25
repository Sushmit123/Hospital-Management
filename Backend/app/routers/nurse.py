from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.dependencies import require_nurse
from app.db.database import get_db
from app.models.medicine import Medicine, MedicineSchedule, MedicineStatus
from app.models.patient import Patient
from app.models.patient_vitals import PatientVital
from app.models.user import User
from app.schemas.vitals import VitalCreate, VitalOut

router = APIRouter(prefix="/api/v1")


@router.get("/nurse/dashboard")
def nurse_dashboard(db: Session = Depends(get_db), current_user: User = Depends(require_nurse)):
    assigned_patients = db.query(Patient).filter(Patient.assigned_nurse_id == current_user.id, Patient.is_deleted.is_(False)).all()
    assigned_patients_count = len(assigned_patients)
    serious_patients_count = sum(1 for p in assigned_patients if p.status.value == "SERIOUS")
    daily_checked_patients_count = db.query(PatientVital.patient_id).filter(PatientVital.nurse_id == current_user.id, PatientVital.measured_at >= datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)).distinct().count()
    pending_medicine_count = db.query(MedicineSchedule).join(Medicine).filter(Medicine.patient_id.in_([p.id for p in assigned_patients]), MedicineSchedule.status == MedicineStatus.PENDING).count()
    pending_vital_checks_count = sum(1 for p in assigned_patients if not any(v.measured_at and v.measured_at.date() == datetime.utcnow().date() for v in p.vitals))

    return {
        "assigned_patients_count": assigned_patients_count,
        "serious_patients_count": serious_patients_count,
        "daily_checked_patients_count": daily_checked_patients_count,
        "pending_medicine_count": pending_medicine_count,
        "pending_vital_checks_count": pending_vital_checks_count,
    }


@router.get("/nurse/patients")
def nurse_patients(db: Session = Depends(get_db), current_user: User = Depends(require_nurse)):
    patients = db.query(Patient).filter(Patient.assigned_nurse_id == current_user.id, Patient.is_deleted.is_(False)).order_by(Patient.updated_at.desc()).all()
    return patients


@router.get("/nurse/patients/{patient_id}")
def nurse_patient_detail(patient_id: str, db: Session = Depends(get_db), current_user: User = Depends(require_nurse)):
    patient = db.query(Patient).filter(Patient.id == patient_id, Patient.is_deleted.is_(False)).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    if patient.assigned_nurse_id != current_user.id:
        raise HTTPException(status_code=403, detail="This patient is not assigned to you")
    latest_vitals = db.query(PatientVital).filter(PatientVital.patient_id == patient_id).order_by(PatientVital.measured_at.desc()).limit(10).all()
    medicines = db.query(Medicine).filter(Medicine.patient_id == patient_id).all()
    schedules = db.query(MedicineSchedule).join(Medicine).filter(Medicine.patient_id == patient_id).order_by(MedicineSchedule.scheduled_time.asc()).all()
    return {
        "patient": patient,
        "latest_vitals": latest_vitals,
        "medicines": medicines,
        "schedules": schedules,
        "recent_monitoring_history": latest_vitals,
    }


@router.post("/nurse/patients/{patient_id}/daily-check", response_model=VitalOut)
def daily_check(patient_id: str, payload: VitalCreate, db: Session = Depends(get_db), current_user: User = Depends(require_nurse)):
    patient = db.query(Patient).filter(Patient.id == patient_id, Patient.is_deleted.is_(False)).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    if patient.assigned_nurse_id != current_user.id:
        raise HTTPException(status_code=403, detail="This patient is not assigned to you")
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
    db.add(vital); db.commit(); db.refresh(vital)
    return vital


@router.get("/nurse/patients/{patient_id}/daily-checks", response_model=list[VitalOut])
def daily_checks(patient_id: str, db: Session = Depends(get_db), current_user: User = Depends(require_nurse)):
    patient = db.query(Patient).filter(Patient.id == patient_id, Patient.is_deleted.is_(False)).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    if patient.assigned_nurse_id != current_user.id:
        raise HTTPException(status_code=403, detail="This patient is not assigned to you")
    return db.query(PatientVital).filter(PatientVital.patient_id == patient_id).order_by(PatientVital.measured_at.desc()).all()

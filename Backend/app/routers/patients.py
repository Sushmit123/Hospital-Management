from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.dependencies import require_admin, require_nurse
from app.db.database import get_db
from app.models.patient import Patient, PatientStatus
from app.models.user import Role, User
from app.schemas.patient import PatientCreate, PatientOut, PatientUpdate

router = APIRouter(prefix="/api/v1")


def get_patient_or_404(db: Session, patient_id: str) -> Patient:
    patient = db.query(Patient).filter(Patient.id == patient_id, Patient.is_deleted.is_(False)).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


def ensure_patient_access(patient: Patient, current_user: User):
    if current_user.role == Role.ADMIN:
        return
    if patient.assigned_nurse_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied to this patient")


@router.post("/patients", response_model=PatientOut)
def create_patient(payload: PatientCreate, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    if db.query(Patient).filter(Patient.patient_code == payload.patient_code).first():
        raise HTTPException(status_code=400, detail="Patient code already exists")
    patient = Patient(**payload.model_dump())
    if payload.status:
        patient.status = PatientStatus(payload.status)
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient


@router.get("/patients", response_model=list[PatientOut])
def list_patients(
    search: str | None = None,
    patient_code: str | None = None,
    from_date: str | None = None,
    status: str | None = None,
    ward: str | None = None,
    assigned_nurse: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    query = db.query(Patient).filter(Patient.is_deleted.is_(False))
    if search:
        query = query.filter(or_(Patient.full_name.ilike(f"%{search}%"), Patient.patient_code.ilike(f"%{search}%")))
    if patient_code:
        query = query.filter(Patient.patient_code.ilike(f"%{patient_code}%"))
    if status:
        query = query.filter(Patient.status == status)
    if ward:
        query = query.filter(Patient.ward.ilike(f"%{ward}%"))
    if assigned_nurse:
        query = query.filter(Patient.assigned_nurse_id == assigned_nurse)
    if from_date:
        try:
            dt = datetime.fromisoformat(from_date)
            query = query.filter(Patient.admission_date >= dt)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid from_date format")
    return query.order_by(Patient.updated_at.desc()).all()


@router.get("/patients/{patient_id}", response_model=PatientOut)
def get_patient(patient_id: str, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    patient = get_patient_or_404(db, patient_id)
    ensure_patient_access(patient, current_user)
    return patient


@router.put("/patients/{patient_id}", response_model=PatientOut)
def update_patient(patient_id: str, payload: PatientUpdate, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    patient = get_patient_or_404(db, patient_id)
    ensure_patient_access(patient, current_user)
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "status" and value is not None:
            setattr(patient, field, PatientStatus(value))
        else:
            setattr(patient, field, value)
    db.commit(); db.refresh(patient)
    return patient


@router.delete("/patients/{patient_id}")
def delete_patient(patient_id: str, db: Session = Depends(get_db), current_user: User = Depends(require_admin)):
    patient = get_patient_or_404(db, patient_id)
    ensure_patient_access(patient, current_user)
    patient.is_deleted = True
    patient.status = PatientStatus.DISCHARGED
    db.commit()
    return {"message": "Patient archived successfully"}

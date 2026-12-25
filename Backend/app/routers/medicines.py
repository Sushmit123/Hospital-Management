from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_active_user, require_admin, require_nurse
from app.db.database import get_db
from app.models.medicine import Medicine, MedicineSchedule, MedicineStatus
from app.models.patient import Patient
from app.models.user import Role, User
from app.schemas.medicine import MedicineCreate, MedicineOut, MedicineScheduleCreate, MedicineScheduleOut

router = APIRouter(prefix="/api/v1")


def ensure_patient_access(db: Session, patient_id: str, current_user: User):
    patient = db.query(Patient).filter(Patient.id == patient_id, Patient.is_deleted.is_(False)).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    if current_user.role == Role.ADMIN:
        return patient
    if patient.assigned_nurse_id != current_user.id:
        raise HTTPException(status_code=403, detail="This patient is not assigned to you")
    return patient


@router.post("/patients/{patient_id}/medicines", response_model=MedicineOut)
def create_medicine(patient_id: str, payload: MedicineCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    patient = ensure_patient_access(db, patient_id, current_user)
    medicine = Medicine(
        patient_id=patient.id,
        medicine_name=payload.medicine_name,
        dosage=payload.dosage,
        frequency=payload.frequency,
        instructions=payload.instructions,
        start_date=payload.start_date,
        end_date=payload.end_date,
        created_by=current_user.id,
        is_active=payload.is_active,
    )
    db.add(medicine); db.commit(); db.refresh(medicine)
    schedule = MedicineSchedule(
        medicine_id=medicine.id,
        scheduled_time=payload.start_date or datetime.utcnow(),
        status=MedicineStatus.PENDING,
        remarks="Created from prescription",
    )
    db.add(schedule); db.commit()
    return medicine


@router.get("/patients/{patient_id}/medicines", response_model=list[MedicineOut])
def list_medicines(patient_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    ensure_patient_access(db, patient_id, current_user)
    return db.query(Medicine).filter(Medicine.patient_id == patient_id).all()


@router.put("/medicines/{medicine_id}", response_model=MedicineOut)
def update_medicine(medicine_id: str, payload: MedicineCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    medicine = db.query(Medicine).filter(Medicine.id == medicine_id).first()
    if not medicine:
        raise HTTPException(status_code=404, detail="Medicine not found")
    ensure_patient_access(db, medicine.patient_id, current_user)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(medicine, field, value)
    db.commit(); db.refresh(medicine)
    return medicine


@router.delete("/medicines/{medicine_id}")
def delete_medicine(medicine_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    medicine = db.query(Medicine).filter(Medicine.id == medicine_id).first()
    if not medicine:
        raise HTTPException(status_code=404, detail="Medicine not found")
    ensure_patient_access(db, medicine.patient_id, current_user)
    medicine.is_active = False
    db.commit()
    return {"message": "Medicine deactivated successfully"}


@router.get("/nurse/medicine-schedules", response_model=list[MedicineScheduleOut])
def nurse_medicine_schedules(db: Session = Depends(get_db), current_user: User = Depends(require_nurse)):
    assigned = db.query(Patient.id).filter(Patient.assigned_nurse_id == current_user.id, Patient.is_deleted.is_(False)).subquery()
    return db.query(MedicineSchedule).join(Medicine, Medicine.id == MedicineSchedule.medicine_id).filter(Medicine.patient_id.in_(db.query(assigned.c.id))).order_by(MedicineSchedule.scheduled_time.asc()).all()


@router.post("/medicine-schedules/{schedule_id}/mark-given", response_model=MedicineScheduleOut)
def mark_given(schedule_id: str, payload: MedicineScheduleCreate | None = None, db: Session = Depends(get_db), current_user: User = Depends(require_nurse)):
    schedule = db.query(MedicineSchedule).filter(MedicineSchedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")
    medicine = db.query(Medicine).filter(Medicine.id == schedule.medicine_id).first()
    if not medicine:
        raise HTTPException(status_code=404, detail="Medicine not found")
    if medicine.patient.assigned_nurse_id != current_user.id:
        raise HTTPException(status_code=403, detail="This patient is not assigned to you")
    schedule.status = MedicineStatus.GIVEN
    schedule.administered_by = current_user.id
    schedule.administered_at = datetime.utcnow()
    if payload:
        schedule.remarks = payload.remarks
    db.commit(); db.refresh(schedule)
    return schedule


@router.post("/medicine-schedules/{schedule_id}/mark-missed", response_model=MedicineScheduleOut)
def mark_missed(schedule_id: str, payload: MedicineScheduleCreate | None = None, db: Session = Depends(get_db), current_user: User = Depends(require_nurse)):
    schedule = db.query(MedicineSchedule).filter(MedicineSchedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")
    medicine = db.query(Medicine).filter(Medicine.id == schedule.medicine_id).first()
    if not medicine:
        raise HTTPException(status_code=404, detail="Medicine not found")
    if medicine.patient.assigned_nurse_id != current_user.id:
        raise HTTPException(status_code=403, detail="This patient is not assigned to you")
    schedule.status = MedicineStatus.MISSED
    schedule.administered_by = current_user.id
    schedule.administered_at = datetime.utcnow()
    if payload:
        schedule.remarks = payload.remarks
    db.commit(); db.refresh(schedule)
    return schedule

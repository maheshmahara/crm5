from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime
from app.database import get_db
from app import models
from app.auth import get_current_user

router = APIRouter()

class TaskCreate(BaseModel):
    contact_id: Optional[int] = None
    opportunity_id: Optional[int] = None
    title: str
    description: Optional[str] = None
    due_date: Optional[date] = None
    priority: str = "medium"
    status: str = "open"
    assigned_to: Optional[int] = None

@router.get("/")
def list_tasks(
    status: Optional[str] = None,
    assigned_to: Optional[int] = None,
    contact_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    q = db.query(models.CRMTask)
    if status:  q = q.filter(models.CRMTask.status == status)
    if assigned_to: q = q.filter(models.CRMTask.assigned_to == assigned_to)
    if contact_id: q = q.filter(models.CRMTask.contact_id == contact_id)
    return q.order_by(models.CRMTask.due_date.asc().nullslast()).all()

@router.post("/")
def create_task(data: TaskCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = models.CRMTask(**data.dict(), created_by=current_user.id)
    db.add(r); db.commit(); db.refresh(r)
    return r

@router.patch("/{task_id}/status")
def update_task_status(task_id: int, status: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    t = db.query(models.CRMTask).filter(models.CRMTask.id == task_id).first()
    if not t: raise HTTPException(404, "Not found")
    t.status = status
    if status == "done": t.completed_at = datetime.utcnow()
    db.commit(); db.refresh(t)
    return t

@router.put("/{task_id}")
def update_task(task_id: int, data: TaskCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    t = db.query(models.CRMTask).filter(models.CRMTask.id == task_id).first()
    if not t: raise HTTPException(404, "Not found")
    for k, v in data.dict().items(): setattr(t, k, v)
    db.commit(); db.refresh(t)
    return t

@router.delete("/{task_id}")
def delete_task(task_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    t = db.query(models.CRMTask).filter(models.CRMTask.id == task_id).first()
    if not t: raise HTTPException(404, "Not found")
    db.delete(t); db.commit()
    return {"message": "Deleted"}

@router.get("/summary")
def tasks_summary(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    open_t = db.query(func.count(models.CRMTask.id)).filter(models.CRMTask.status == "open").scalar()
    overdue = db.query(func.count(models.CRMTask.id)).filter(
        models.CRMTask.status.in_(["open","in_progress"]),
        models.CRMTask.due_date < func.current_date()
    ).scalar()
    done = db.query(func.count(models.CRMTask.id)).filter(models.CRMTask.status == "done").scalar()
    return {"open": open_t, "overdue": overdue, "done": done}

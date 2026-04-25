from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app import models
from app.auth import get_current_user

router = APIRouter()

@router.get("/summary")
def crm_summary(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    contacts = db.query(func.count(models.CRMContact.id)).scalar() or 0
    suppliers = db.query(func.count(models.CRMContact.id)).filter(models.CRMContact.type=="supplier").scalar() or 0
    customers = db.query(func.count(models.CRMContact.id)).filter(models.CRMContact.type=="customer").scalar() or 0
    leads = db.query(func.count(models.CRMContact.id)).filter(models.CRMContact.type=="lead").scalar() or 0

    open_tasks = db.query(func.count(models.CRMTask.id)).filter(models.CRMTask.status=="open").scalar() or 0
    overdue_tasks = db.query(func.count(models.CRMTask.id)).filter(
        models.CRMTask.status.in_(["open","in_progress"]),
        models.CRMTask.due_date < func.current_date()
    ).scalar() or 0

    pipeline_value = db.query(func.sum(models.CRMOpportunity.value_rs)).filter(
        models.CRMOpportunity.stage.notin_(["won","lost"])
    ).scalar() or 0

    won_value = db.query(func.sum(models.CRMOpportunity.value_rs)).filter(
        models.CRMOpportunity.stage == "won"
    ).scalar() or 0

    total_orders = db.query(func.count(models.CRMOrder.id)).scalar() or 0
    pending_orders = db.query(func.count(models.CRMOrder.id)).filter(
        models.CRMOrder.status.in_(["pending","confirmed","processing"])
    ).scalar() or 0
    total_order_value = db.query(func.sum(models.CRMOrder.total_rs)).scalar() or 0

    recent_interactions = db.query(models.CRMInteraction).order_by(
        models.CRMInteraction.interaction_date.desc()
    ).limit(10).all()

    pipeline_stages = db.query(
        models.CRMOpportunity.stage,
        func.count(models.CRMOpportunity.id).label("count"),
        func.sum(models.CRMOpportunity.value_rs).label("value"),
    ).group_by(models.CRMOpportunity.stage).all()

    return {
        "contacts": {"total": contacts, "suppliers": suppliers, "customers": customers, "leads": leads},
        "tasks": {"open": open_tasks, "overdue": overdue_tasks},
        "pipeline": {
            "active_value": float(pipeline_value),
            "won_value": float(won_value),
            "stages": [{"stage": r.stage, "count": r.count, "value": float(r.value or 0)} for r in pipeline_stages],
        },
        "orders": {"total": total_orders, "pending": pending_orders, "total_value": float(total_order_value)},
        "recent_interactions": recent_interactions,
    }

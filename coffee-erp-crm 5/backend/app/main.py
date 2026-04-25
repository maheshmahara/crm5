from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.routers import (
    auth, batches, procurement, processing,
    costing, inventory, sales, expenses, dashboard, reports,
    crm_contacts, crm_interactions, crm_tasks,
    crm_opportunities, crm_quotations, crm_orders, crm_dashboard
)

app = FastAPI(
    title="Coffee ERP + CRM System",
    description="Complete ERP+CRM for Coffee Value Chain",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)

# ERP routes
app.include_router(auth.router,         prefix="/api/auth",        tags=["Auth"])
app.include_router(batches.router,      prefix="/api/batches",     tags=["Batches"])
app.include_router(procurement.router,  prefix="/api/procurement", tags=["Procurement"])
app.include_router(processing.router,   prefix="/api/processing",  tags=["Processing"])
app.include_router(costing.router,      prefix="/api/costing",     tags=["Costing"])
app.include_router(inventory.router,    prefix="/api/inventory",   tags=["Inventory"])
app.include_router(sales.router,        prefix="/api/sales",       tags=["Sales"])
app.include_router(expenses.router,     prefix="/api/expenses",    tags=["Expenses"])
app.include_router(dashboard.router,    prefix="/api/dashboard",   tags=["Dashboard"])
app.include_router(reports.router,      prefix="/api/reports",     tags=["Reports"])

# CRM routes
app.include_router(crm_contacts.router,      prefix="/api/crm/contacts",      tags=["CRM - Contacts"])
app.include_router(crm_interactions.router,  prefix="/api/crm/interactions",  tags=["CRM - Interactions"])
app.include_router(crm_tasks.router,         prefix="/api/crm/tasks",         tags=["CRM - Tasks"])
app.include_router(crm_opportunities.router, prefix="/api/crm/opportunities", tags=["CRM - Opportunities"])
app.include_router(crm_quotations.router,    prefix="/api/crm/quotations",    tags=["CRM - Quotations"])
app.include_router(crm_orders.router,        prefix="/api/crm/orders",        tags=["CRM - Orders"])
app.include_router(crm_dashboard.router,     prefix="/api/crm/dashboard",     tags=["CRM - Dashboard"])

@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "Coffee ERP+CRM API v2"}

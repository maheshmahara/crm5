# ☕ Coffee ERP System

A complete, production-ready ERP system for Coffee Value Chain management — built directly from your Excel costing model.

---

## 🏗 Architecture

```
coffee-erp/
├── docker-compose.yml          # Orchestrates all 4 services
├── backend/                    # FastAPI Python API
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── main.py             # App entry + CORS
│       ├── database.py         # SQLAlchemy engine
│       ├── models.py           # All DB models
│       ├── auth.py             # JWT authentication
│       ├── costing_engine.py   # Excel calculation engine
│       └── routers/
│           ├── auth.py
│           ├── batches.py
│           ├── procurement.py
│           ├── processing.py
│           ├── costing.py
│           ├── inventory.py
│           ├── sales.py
│           ├── expenses.py
│           ├── dashboard.py
│           └── reports.py
├── frontend/                   # React + Vite SPA
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── App.jsx             # Router + Layout
│       ├── index.css           # Global styles
│       ├── api/client.js       # Axios + auth
│       ├── hooks/useAuth.jsx   # Auth context
│       └── pages/
│           ├── Login.jsx
│           ├── Dashboard.jsx   # KPIs + Annual P&L chart
│           ├── Batches.jsx     # Batch list
│           ├── BatchForm.jsx   # Create/edit batch (mirrors Excel Inputs)
│           ├── Costing.jsx     # Summary_Compare equivalent
│           ├── Procurement.jsx
│           ├── Processing.jsx
│           ├── Inventory.jsx
│           ├── Sales.jsx
│           ├── Expenses.jsx    # GL Chart of Accounts
│           └── Reports.jsx     # Excel export
├── nginx/nginx.conf            # Reverse proxy
└── db/init.sql                 # Schema + seed data
```

## 🚀 Quick Start

### Prerequisites
- Docker Desktop (or Docker Engine + Docker Compose)

### 1. Run Everything

```bash
cd coffee-erp
docker compose up --build
```

That's it. All 4 services start automatically:
| Service | URL |
|---------|-----|
| **ERP Web App** | http://localhost |
| **API** | http://localhost/api |
| **API Docs (Swagger)** | http://localhost/api/docs |
| **Database** | localhost:5432 |

### 2. Login

| Field | Value |
|-------|-------|
| Username | `admin` |
| Password | `secret` |

---

## 📊 Excel → ERP Mapping

| Excel Sheet | ERP Module |
|-------------|-----------|
| `Inputs` | Batches → New Batch form |
| `Fresh Cherry` | Costing → auto-calculated per batch |
| `Dry Cherry` | Costing → auto-calculated per batch |
| `Parchment` | Costing → auto-calculated per batch |
| `Green Beans` | Costing → auto-calculated per batch |
| `Summary_Compare` | Costing → Comparison Table |
| `Annual_PnL` | Dashboard → Annual P&L + Reports |
| `Accounts_Map` | Expenses → GL Chart of Accounts |

---

## 🧮 Costing Engine

The `costing_engine.py` replicates **all** Excel formulas exactly:

```
Fresh Cherry → Parchment (× yield 0.30)
           → Green Bean (× yield 0.75)
           → Roasted (× yield 0.85)
           → Cups (× 50 cups/kg)

Dry Cherry → Green Bean (× yield 0.50)
          → Roasted (× yield 0.85)
          → Cups (× 50 cups/kg)

Parchment → Green Bean (× yield 0.75)
         → Roasted (× yield 0.85)
         → Cups (× 50 cups/kg)

Green Bean → Roasted (× yield 0.85)
          → Cups (× 50 cups/kg)
```

All yields, costs, prices, and fixed costs are editable per-batch.

---

## 🗄 Database Schema

| Table | Purpose |
|-------|---------|
| `users` | Auth, roles (admin/manager/operator/viewer) |
| `input_parameters` | Batch inputs — volumes, prices, yields, cost rates |
| `costing_results` | Auto-calculated costing for each batch/source |
| `procurement` | Raw material purchase records |
| `processing_stages` | Pulping, hulling, roasting, packaging logs |
| `inventory` | Live stock levels per stage |
| `sales` | Cup and product sales |
| `expenses` | GL expense ledger |
| `audit_log` | Full audit trail |

---

## 🔑 Default Credentials & Security

**Change these in production:**

```yaml
# docker-compose.yml
POSTGRES_PASSWORD: erp_secure_pass_2024      # Change this
SECRET_KEY: super-secret-jwt-key-change-...  # Change this
```

---

## 📦 Individual Service Commands

```bash
# Start only the database
docker compose up db

# Rebuild only backend after code changes
docker compose up --build backend

# View logs
docker compose logs -f backend

# Stop everything
docker compose down

# Stop and delete all data (fresh start)
docker compose down -v
```

---

## 🔌 REST API Reference

All endpoints require `Authorization: Bearer <token>` except `/api/auth/token`.

```
POST   /api/auth/token                  Login → get JWT
GET    /api/auth/me                     Current user

GET    /api/batches/                    List batches
POST   /api/batches/                    Create batch (auto-calculates costing)
PUT    /api/batches/{id}                Update batch
DELETE /api/batches/{id}                Delete batch
POST   /api/batches/{id}/calculate      Recalculate costing

GET    /api/costing/                    All costing results
GET    /api/costing/compare             Source comparison (Summary_Compare)
GET    /api/costing/batch/{id}          Costing for a specific batch

GET    /api/dashboard/kpis              All KPIs
GET    /api/dashboard/profit-by-source  Profit grouped by source
GET    /api/dashboard/annual-pnl        Annual P&L (mirrors Excel sheet)

GET    /api/reports/export/costing-report   Download Excel report
```

---

## 🔧 Customisation

### Add a new user role
Edit `app/auth.py` → `require_role()` and `app/models.py` → `User.role` check constraint.

### Change default yields / costs
Edit `db/init.sql` → `INSERT INTO input_parameters` default values,
or update via the Batch form in the UI.

### Connect to external systems
The FastAPI backend exposes a full REST API — connect your accounting software,
POS system, or mobile app directly.

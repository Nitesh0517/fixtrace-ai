# FIXTRACE — AI-Powered Road Safety Intervention Verification & Monitoring Platform

**Tagline:** *Every Intervention. Verified. Every Road. Accountable.*  
**Event:** IIT Madras Road Safety Hackathon 2027  
**Theme:** Safer Speeds on Rural Roads and Highways (with Pedestrian Safety applications)

---

## Overview

India identifies hazardous road locations and deploys corrective countermeasures (speed-limit signs, rumble strips, chevron curve boards, crash barriers, pedestrian crossings, road markings, and highway lighting). However, once repairs begin or contracts close, authorities lack an independent system to verify that the intervention was completed as specified, remains functional over time, and produces measurable safety outcomes.

**FIXTRACE** is an AI-powered infrastructure accountability and lifecycle monitoring system that answers six core questions for every intervention:

1. **What was the original road safety problem?** (Stage 1: Identify)
2. **What corrective intervention was proposed?** (Stage 2: Register)
3. **Was the intervention actually implemented?** (Stage 3: AI Visual Verification + Human Audit)
4. **Is the infrastructure still in acceptable condition?** (Stage 4: Longitudinal Inspections & Alerts)
5. **Is the intervention producing the intended safety outcome?** (Stage 5: Evidence-Based Speed & Crash Analytics)
6. **Does the location require another inspection or maintenance?** (Stage 6: Risk Prioritization & PDF Dossiers)

---

## Project Structure

```text
FIXTRACE/
├── frontend/                  # React 18 + TypeScript + Vite + Tailwind + Leaflet + Recharts
├── backend/                   # FastAPI + SQLAlchemy + Alembic + ReportLab + OpenCV/YOLO
│   ├── app/
│   │   ├── api/               # REST endpoints (auth, interventions, inspections, evidence, verification, analytics, alerts, reports, users)
│   │   ├── core/              # Config, database, JWT security & RBAC
│   │   ├── models/            # 10 SQLAlchemy tables
│   │   ├── schemas/           # Pydantic v2 request/response schemas
│   │   ├── services/          # CV pipeline, before-after comparison, geospatial clustering, alerts, PDF generator
│   │   ├── utils/             # Image validation, EXIF privacy stripping, OpenCV preprocessing
│   │   └── seed_demo.py       # Idempotent demo dataset + synthetic road evidence image generator
│   ├── alembic/               # Database migrations
│   └── tests/                 # Pytest API + AI unit & integration tests
├── ai/                        # Modular CV pipeline docs, model weights dir, CLI inspection script
├── docs/                      # Architecture, API, Database Schema, and AI Pipeline documentation
├── demo/                      # Demo scenarios (A-F) and sample road-scene evidence images
└── docker-compose.yml         # PostgreSQL/PostGIS + FastAPI + Nginx Frontend stack
```

---

## Local Development Setup

### Prerequisites
- **Python 3.12** (recommended for full OpenCV / PyTorch / Ultralytics compatibility)
- **Node.js 20+** and **npm 10+**
- Optional: **PostgreSQL 16 + PostGIS 3.4** (SQLite fallback `backend/fixtrace.db` is configured automatically for local development)

### 1. Backend Setup & Startup

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
copy .env.example .env
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

On first startup, FastAPI automatically initializes the database schema and idempotently seeds **12 demonstration road interventions**, **3 authorities**, **5 RBAC user accounts**, synthetic **before/after/damaged road photographs**, **OpenCV AI verifications**, **field inspections**, **maintenance alerts**, and **speed telemetry** (all explicitly flagged `DEMO DATA`).

Swagger/OpenAPI documentation is available at: `http://localhost:8000/docs`

### 2. Frontend Setup & Startup

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` and proxies `/api/*` requests to `http://127.0.0.1:8000`.

### 3. Database Migrations (Alembic)

```powershell
cd backend
.\.venv\Scripts\alembic.exe upgrade head
```

---

## Environment Variables (`backend/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///./fixtrace.db` | SQLAlchemy DB connection (`postgresql+psycopg2://...` for PostgreSQL/PostGIS) |
| `SECRET_KEY` | dev key | JWT signing secret (must be replaced in production) |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origins |
| `STORAGE_BACKEND` | `local` | `local` or `cloudinary` |
| `MAX_UPLOAD_SIZE_MB` | `10` | Maximum uploaded evidence image size |
| `ENABLE_YOLO` | `true` | Enables Ultralytics YOLOv8n when weights are present |
| `YOLO_MODEL_PATH` | `../ai/models/yolov8n.pt` | Path to YOLO weights file |
| `GEMINI_API_KEY` | `""` | Optional Google Gemini Vision API key (local CV works standalone if empty) |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Gemini model ID when `GEMINI_API_KEY` is provided |

Frontend environment variable (`frontend/.env`):
- `VITE_API_URL`: Leave empty in dev (uses Vite proxy), set to deployed backend URL (e.g., `https://fixtrace-api.onrender.com`) for Vercel production builds.

---

## Demo Credentials (Password: `Fixtrace@2027`)

| Role | Email | Capabilities |
| --- | --- | --- |
| **Road Safety Authority** | `authority@fixtrace.gov.in` | Full intervention CRUD, verification, human review override, inspections, alerts |
| **Field Inspector** | `inspector@fixtrace.gov.in` | Upload road photos, run AI verification, log inspections & alerts |
| **Maintenance Officer** | `maintenance@fixtrace.gov.in` | Acknowledge, assign, and resolve maintenance alerts, update repairs |
| **Administrator** | `admin@fixtrace.gov.in` | Full system access + user & role management |
| **Read-Only Evaluator** | `evaluator@fixtrace.gov.in` | Inspect dashboards, maps, analytics, and PDF reports (mutations blocked with HTTP 403) |

---

## Testing & Verified Results

### Backend & AI Tests (Pytest)
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```
*(Verified: 25/25 tests passing covering auth/RBAC, CRUD, upload sanitization, EXIF GPS privacy policy, OpenCV/YOLO fallback, PDF exports, pilot telemetry & DiD calculations, AI Copilot grounded queries & Gemini fallback, dataset validation, and security hardening.)*

### Frontend Unit Tests, Production Build & Browser E2E
```powershell
cd frontend
npm test
npm run build
npm run test:e2e
```
*(Verified: 9/9 Vitest tests passing, clean Vite build with `86.46 kB` initial JS chunk, and 2/2 Playwright browser E2E + responsive checks passing.)*

### AI Controlled Benchmark Evaluation
```powershell
backend\.venv\Scripts\python.exe ai\evaluation.py
```
*(Controlled 64-case synthetic benchmark: Precision `0.8235`, Recall `0.8000`, F1 `0.8116`, stress escalation `95.8%`. Real-world Indian highway accuracy requires annotated Indian field imagery per [ai/REAL_WORLD_VALIDATION_PLAN.md](ai/REAL_WORLD_VALIDATION_PLAN.md).)*

---

## Data, Licensing & Privacy

- **Public Dataset Research & Acquisition:** [docs/INDIAN_ROAD_DATASETS.md](docs/INDIAN_ROAD_DATASETS.md) and [ai/dataset/README.md](ai/dataset/README.md) document IDD (IIIT Hyderabad academic license), MTSD (`CC BY-NC-SA`), Kaggle Indian Traffic Sign datasets (`CC0` / `MIT`), BDD100K, and RDD2022. Restricted datasets are never auto-downloaded or redistributed.
- **Privacy Protection:** Uploaded evidence photographs undergo Pillow re-encoding to strip EXIF camera/GPS metadata; zero facial recognition or ANPR tracking is performed.
- **Demo Data Identification:** All seeded interventions, synthetic images, and simulated speed observations are explicitly tagged `DEMO DATA`.

---

## Demo & Pitch Documentation

- **Quick Demo Startup & Reset:** [demo/START_DEMO.md](demo/START_DEMO.md) (`backend\.venv\Scripts\python.exe demo\reset_demo.py`)
- **Hackathon Walkthrough:** [demo/HACKATHON_DEMO_GUIDE.md](demo/HACKATHON_DEMO_GUIDE.md)
- **2-Minute Demo Video Script:** [demo/VIDEO_SCRIPT.md](demo/VIDEO_SCRIPT.md)
- **10-Slide Pitch Deck Outline:** [docs/PITCH_DECK.md](docs/PITCH_DECK.md)
- **Pilot, Governance & AI Copilot Guides:** [docs/FIELD_PILOT_PLAN.md](docs/FIELD_PILOT_PLAN.md), [docs/IMPACT_MEASUREMENT_FRAMEWORK.md](docs/IMPACT_MEASUREMENT_FRAMEWORK.md), [docs/ROAD_AUTHORITY_ADOPTION.md](docs/ROAD_AUTHORITY_ADOPTION.md), [docs/DATA_GOVERNANCE.md](docs/DATA_GOVERNANCE.md), [docs/PILOT_EVALUATION_TEMPLATE.md](docs/PILOT_EVALUATION_TEMPLATE.md), [docs/AI_COPILOT_ARCHITECTURE.md](docs/AI_COPILOT_ARCHITECTURE.md), [docs/DECISION_SUPPORT_ENGINE.md](docs/DECISION_SUPPORT_ENGINE.md), [docs/RESPONSIBLE_AI_COPILOT.md](docs/RESPONSIBLE_AI_COPILOT.md), [docs/COPILOT_TEST_REPORT.md](docs/COPILOT_TEST_REPORT.md)
- **Technical, Security, UI/UX, Performance & E2E Reports:** [docs/TECHNICAL_AUDIT.md](docs/TECHNICAL_AUDIT.md), [docs/SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md), [docs/UI_UX_AUDIT.md](docs/UI_UX_AUDIT.md), [docs/FRONTEND_PERFORMANCE_REPORT.md](docs/FRONTEND_PERFORMANCE_REPORT.md), [docs/E2E_TEST_REPORT.md](docs/E2E_TEST_REPORT.md), [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md), [docs/SUBMISSION_CHECKLIST.md](docs/SUBMISSION_CHECKLIST.md)

---

## Responsible AI & Known Limitations

- **No Auto-Certification:** FIXTRACE never certifies IRC engineering compliance or road safety from photographs alone. Visual detections report real confidence scores, surface uncertainty flags (poor lighting, blur, viewpoint mismatch, non-COCO asset classes), and enforce a **Human Authority Review** workflow.
- **Pretrained Model Scope:** General COCO YOLOv8n detects `stop sign`, `traffic light`, vehicles, and pedestrians, not speed-limit numerals, chevron angles, or guardrail structural bolt torque. Deterministic OpenCV geometric, stripe-periodicity, and guardrail contour analyzers bridge road-asset feature inspection, while explicitly marking structural/retroreflectivity checks as requiring human inspection.
- **No Fabricated Statistics:** Speed and crash analytics clearly tag data provenance (`MEASURED`, `DEMO DATA`, `ESTIMATED`, `UNAVAILABLE`) and never invent accident reduction percentages.
- **Privacy Protection:** Uploaded evidence images have EXIF metadata stripped on ingest, and no facial recognition or license-plate tracking is performed.

---

## Deployment Guide

### Docker Compose (Full Stack with PostGIS)
```bash
docker compose up --build
```

### Cloud Deployment (Vercel + Render + Managed PostgreSQL)
1. **Database:** Provision a managed PostgreSQL instance with PostGIS enabled (`CREATE EXTENSION IF NOT EXISTS postgis;`).
2. **Backend (Render):** Deploy `backend/` as a Python Web Service using `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Configure `DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS`, and optional `CLOUDINARY_*` / `GEMINI_API_KEY`.
3. **Frontend (Vercel):** Deploy `frontend/` with root directory `frontend`, build command `npm run build`, output directory `dist`, and `VITE_API_URL` pointing to your Render backend URL.

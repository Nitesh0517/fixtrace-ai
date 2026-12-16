# FIXTRACE System Architecture

## 1. High-Level Architecture

FIXTRACE uses a decoupled three-tier architecture designed for government road-safety accountability:

```text
[React 18 SPA (Vercel / Vite)]
   │  HTTPS REST + JWT Bearer + Multipart Form Uploads
   ▼
[FastAPI Application Server (Render / Uvicorn)]
   ├── Auth & RBAC Middleware (PyJWT + bcrypt + 5-role guards)
   ├── Rate Limiter & CORS Layer
   ├── Modular Computer Vision Pipeline
   │     ├── Image Validation & EXIF Stripping (Pillow)
   │     ├── Preprocessing & Quality Diagnostics (OpenCV CLAHE / Laplacian)
   │     ├── Object & Asset Detection (Ultralytics YOLOv8n + OpenCV Analyzers)
   │     ├── Before/After Comparison (ORB alignment + SSIM + HSV Histograms)
   │     └── Optional Multimodal Interpretation (Gemini Vision API)
   ├── Geospatial & Risk Scoring Services (Haversine clustering + Transparent Priority Index)
   └── PDF Dossier Generator (ReportLab)
   │
   ▼
[PostgreSQL + PostGIS (SQLite fallback in local development)]
```

## 2. Core Design Principles

1. **Evidence Immutability:** Field inspections and AI verification runs append new historical records rather than overwriting past evidence.
2. **Human-in-the-Loop Governance:** AI outputs are advisory. Human authority reviewers can confirm or override verification states with audited review notes.
3. **Graceful Degradation:** If `GEMINI_API_KEY` is omitted or `yolov8n.pt` is absent, the deterministic OpenCV road-infrastructure pipeline continues functioning without crashing or fabricating results.
4. **Data Provenance Separation:** Analytics explicitly separate `measured`, `demo`, `estimated`, and `unavailable` data sources.

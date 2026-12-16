# FIXTRACE REST API Documentation

Interactive OpenAPI/Swagger UI is served at `/docs` and ReDoc at `/redoc`.

## Authentication
- `POST /api/auth/register` — Register a field inspector or evaluator account; returns JWT access token.
- `POST /api/auth/login` — Authenticate with email and password; returns JWT Bearer token and user profile.
- `GET /api/auth/me` — Return currently authenticated user profile.

## Interventions
- `GET /api/interventions` — List interventions with filtering (`search`, `status`, `verification_status`, `intervention_type`, `severity`) and sorting (`sort_by`, `sort_order`).
- `POST /api/interventions` — Register hazardous road location + proposed intervention (Roles: `admin`, `authority`, `inspector`).
- `GET /api/interventions/{id}` — Retrieve full intervention details.
- `PUT /api/interventions/{id}` — Update intervention fields or location coordinates.
- `DELETE /api/interventions/{id}` — Delete intervention and cascading records (Roles: `admin`, `authority`).

## Inspections
- `GET /api/inspections` — List chronological inspection records (optional `intervention_id`, `condition` filters).
- `POST /api/inspections` — Log field inspection; automatically generates a `MaintenanceAlert` if condition is `damaged`, `missing`, `deteriorated`, or `obstructed`.
- `GET /api/inspections/{id}` — Get single inspection record.
- `PUT /api/inspections/{id}` — Update inspection notes/condition.

## Evidence & AI Verification
- `POST /api/evidence/upload` — Multipart upload (`.jpg`, `.jpeg`, `.png`, max 10 MB). Validates image integrity, strips EXIF metadata, computes SHA-256 hash.
- `GET /api/evidence` / `GET /api/evidence/{id}` — Retrieve evidence metadata.
- `GET /api/uploads/{filename}` — Serve stored image evidence.
- `POST /api/verification/analyze` — Execute modular CV pipeline (+ optional before/after comparison and optional Gemini Vision).
- `POST /api/verification/compare` — Compare before and after evidence images directly.
- `GET /api/verification/intervention/{intervention_id}` — List verification history for an intervention.
- `GET /api/verification/{id}` — Fetch single verification record.
- `POST /api/verification/{id}/review` — Human authority review / override with audit trail.

## Analytics, Alerts, Reports & Administration
- `GET /api/analytics/dashboard` — Live database KPIs, status distributions, condition trends, recent inspections, critical alerts, and geospatial points.
- `GET /api/analytics/pilot` — Dedicated pilot KPIs, data quality indicators, review backlog, and speed-observation provenance.
- `GET /api/analytics/interventions` — Breakdown by road category and severity.
- `GET /api/analytics/effectiveness` — Paired before/after mean/median/85th percentile speed, violation rate, confounders, control-site DiD, and crash/near-miss comparisons with provenance tags.
- `POST /api/analytics/effectiveness` — Record speed or conflict observations.
- `GET /api/analytics/risk-prioritization` — Transparent 0-100 operational maintenance prioritization scores with reasons and inspection cadence recommendations.
- `GET /api/analytics/clusters` — Spatial clusters of interventions requiring maintenance.
- `POST /api/analytics/assistant` — Evidence-grounded AI inspection assistant querying live DB records.
- `GET /api/alerts` / `POST /api/alerts` / `PATCH /api/alerts/{id}` — Maintenance alert lifecycle (`open` -> `acknowledged` -> `assigned` -> `resolved`).
- `GET /api/reports/intervention/{id}` — Structured JSON accountability report.
- `GET /api/reports/export/{id}` — Downloadable ReportLab PDF report.
- `GET /api/reports/authority-summary` — Portfolio-level Road Authority JSON summary.
- `GET /api/reports/export-summary` — Downloadable Road Authority Pilot Portfolio PDF report.
- `GET /api/users` / `POST /api/users` / `PATCH /api/users/{id}` — User and RBAC management (Admin/Authority).
- `GET /api/authorities` / `POST /api/authorities` — Road authority registry.
- `GET /api/activity-logs` — Immutable audit log feed.

## AI Copilot & Decision Support (Authenticated RBAC Required)
- `POST /api/copilot/query` — Role-aware natural-language query returning `verified_database_facts`, `ai_interpretation`, `missing_information`, `recommendations_requiring_human_approval`, and supporting records (Gemini grounded + deterministic DB rule fallback).
- `POST /api/copilot/summarize` — Generate grounded before/after evidence, condition, uncertainty, and maintenance summary for a selected intervention.
- `GET /api/copilot/priorities` — Role-scoped explainable maintenance & inspection priority queue.
- `GET /api/copilot/report/{intervention_id}` — Structured 9-section Decision Support Brief JSON.
- `GET /api/copilot/report/{intervention_id}/pdf` — Downloadable 9-section Copilot Decision Brief PDF.
- `POST /api/copilot/actions/escalate` — Human-approved escalation creating a tracked `MaintenanceAlert` (`admin`, `authority`, `inspector` only; `403` for `evaluator`/`maintenance`).

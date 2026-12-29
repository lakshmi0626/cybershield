# CyberShield — Intelligent Security Monitoring Platform

CyberShield is a full-stack defensive cybersecurity monitoring platform that tracks authentication events for registered accounts, detects suspicious login behavior with an explainable rule engine and Scikit-learn Isolation Forest microservice, manages security alerts, streams real-time telemetry over Socket.IO, and exports CSV/PDF reports.

> **Responsible Use Notice:** CyberShield monitors only systems and accounts explicitly registered inside the application. It does not perform unauthorized access, credential theft, password collection, or offensive actions. Demo datasets included are synthetic and clearly labeled (`isSimulated: true`).

## Architecture Overview

```
cybershield/
├── frontend/          # React 18 + Vite + Tailwind CSS + Recharts + Socket.IO Client
├── backend/           # Node.js + Express + Sequelize (PostgreSQL) + Socket.IO + Jest
├── ai-service/        # Python FastAPI + Scikit-learn Isolation Forest + Pandas + NumPy
├── database/          # PostgreSQL init.sql & reference schema.sql
├── docs/API.md        # REST API documentation
├── docker-compose.yml # Full-stack orchestration
└── .env.example       # Environment variable placeholders
```

## Key Features

- **Role-Based Access Control (RBAC):** `super_admin`, `security_analyst`, and `registered_user`.
- **Hardened Authentication:** Registration, login/logout with active session tracking (`token_jti`), JWT verification, bcrypt hashing, forgot/reset password flow, failed attempt tracking, and configurable account lockout.
- **Login Activity Monitoring:** Tracks timestamp, IP, browser, OS, device type, approximate location (when permitted), login status, session ID, and risk score.
- **Explainable Rule-Based Detection (0–100):** Flags multiple failed attempts, rapid attempts, new devices, unusual locations, off-hours logins, rapid location changes, and excessive simultaneous sessions (`0–29` Low, `30–69` Medium, `70–100` High).
- **AI Anomaly Detection Microservice:** Separate Python FastAPI service running Scikit-learn `IsolationForest` trained on synthetic login telemetry, returning anomaly scores, risk classification, human-readable explanations, and safe fallback behavior when training data is insufficient.
- **Alert & Incident Management:** Full workflow (`New`, `Investigating`, `Resolved`, `False Positive`), filtering, search, sorting, analyst assignment, and investigation notes.
- **Real-Time SOC Monitoring:** Authorized Socket.IO rooms stream live logins, security events, alerts, status updates, and notifications.
- **Reports & Exports:** Downloadable CSV (with formula-injection protection) and PDF reports for login activity, failed logins, security incidents, anomaly detection, and monthly security summaries.
- **Security Controls:** Helmet headers, strict CORS, rate limiting, `express-validator`, Sequelize parameterized queries, XSS/null-byte sanitization, session revocation, and audit logging.

## Demo Data (Simulated)

When `SEED_DEMO_DATA=true`, the backend seeds reproducible simulated records:
- **100** registered users
- **500** login attempts (spanning 30 days)
- **50** security events
- **20** security alerts
- **40** AI anomaly predictions
- **28** user sessions (22 active)

Default demo account usernames/emails (configure passwords via `.env` variables `DEMO_ADMIN_PASSWORD`, `DEMO_ANALYST_PASSWORD`, `DEMO_USER_PASSWORD`):
| Role | Username | Email | Env Variable |
|---|---|---|---|
| Super Admin | `admin.cybershield` | `admin@cybershield.local` | `DEMO_ADMIN_PASSWORD` |
| Security Analyst | `analyst.soc` | `analyst@cybershield.local` | `DEMO_ANALYST_PASSWORD` |
| Registered User | `user.demo` | `user@cybershield.local` | `DEMO_USER_PASSWORD` |

> Never deploy with default placeholder secrets or demo accounts enabled in production.

## Quick Start with Docker Compose

1. Copy environment variables and update secrets:
   ```bash
   cp .env.example .env
   ```
2. Build and start all services (`postgres`, `ai-service`, `backend`, `frontend`):
   ```bash
   docker compose up --build -d
   ```
3. Access the platform:
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:5000/api/health
   - AI Service Docs: http://localhost:8000/docs

Migrations and demo seeding run automatically when the `backend` container starts.

## Local Development Setup

### 1. AI Microservice (Python FastAPI)
```bash
cd ai-service
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Run AI tests:
```bash
pytest
```

### 2. Backend API (Node.js + PostgreSQL)
```bash
cd backend
npm install
# Configure DB_* and JWT_SECRET in ../.env or backend/.env
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
npm run dev
```
For quick local demo evaluation without PostgreSQL, set `DB_DIALECT=sqlite DB_STORAGE=./dev.sqlite SEED_DEMO_DATA=true npm start`.

Run backend tests (uses isolated in-memory SQLite automatically):
```bash
npm test
```

### 3. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Run frontend tests & production build:
```bash
npm test
npm run build
```

## API Documentation

See [docs/API.md](docs/API.md) for endpoint contracts, query parameters, RBAC permissions, and error formats.

## Model Disclaimer

The AI anomaly detection service (`IsolationForest-v1`) is initialized with a synthetic login telemetry dataset for baseline demonstration. Its scores and explanations are advisory indicators to assist human analysts and do not represent real-world threat certainty.

# CyberShield REST API Reference

Base URL: `http://localhost:5000/api`

All protected endpoints require an `Authorization: Bearer <JWT>` header whose `jti` corresponds to an active row in `user_sessions`.

## Authentication (`/auth`)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a new `registered_user` account. |
| POST | `/auth/login` | Public | Authenticate by `identifier` (email/username) + `password`. Runs rule + AI risk scoring. |
| POST | `/auth/logout` | Any | Revokes current JWT session immediately. |
| POST | `/auth/forgot-password` | Public | Generates a hashed password reset token. |
| POST | `/auth/reset-password` | Public | Resets password, clears lockout, revokes active sessions. |
| GET | `/auth/me` | Any | Returns current user profile, active session count, and last 10 logins. |

## Dashboard (`/dashboard`) — `super_admin`, `security_analyst`

| Method | Path | Description |
|---|---|---|
| GET | `/dashboard/overview` | KPI totals, recent logins, latest alerts, high-risk users, recent events, service health. |
| GET | `/dashboard/login-trends?days=14` | Daily series for total, success, failed, suspicious logins, incidents, anomalies, and avg risk. |
| GET | `/dashboard/threat-distribution` | Alert counts by severity, status, and category, plus event severity counts. |

## Monitoring & Sessions

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/logins` | Any (scoped) | Paginated login attempts. Filter by `status`, `riskLevel`, `search`, `startDate`, `endDate`, `sortBy`, `sortOrder`. |
| GET | `/logins/:id` | Any (scoped) | Single login record details. |
| GET | `/security-events` | Admin/Analyst | Paginated rule and AI security events. |
| GET | `/sessions` | Any (scoped) | Active/revoked sessions. |
| DELETE | `/sessions/:id` | Any (scoped) | Revokes a session immediately. |

## Alerts (`/alerts`) — `super_admin`, `security_analyst`

| Method | Path | Description |
|---|---|---|
| GET | `/alerts` | Paginated alerts with `status`, `severity`, `category`, `search`, `sortBy`, `sortOrder`. |
| GET | `/alerts/:id` | Detailed alert with associated user, security event, and investigation notes. |
| PATCH | `/alerts/:id/status` | Update `status` (`New`, `Investigating`, `Resolved`, `False Positive`), `assignedTo`, `resolutionSummary`. |
| POST | `/alerts/:id/notes` | Append an investigation note. |

## Users (`/users`)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/users` | Admin/Analyst | Paginated users list with `search`, `role`, `status`. |
| GET | `/users/roles` | Admin/Analyst | Role definitions. |
| GET | `/users/:id` | Self or Admin/Analyst | User profile, recent sessions, recent logins. |
| PATCH | `/users/:id` | Self (basic) / Super Admin (full) | Update profile, role, suspension status, or unlock account. |
| DELETE | `/users/:id` | Super Admin | Delete user account. |

## AI Anomaly Detection (`/ai`) — `super_admin`, `security_analyst`

| Method | Path | Description |
|---|---|---|
| GET | `/ai/status` | Health and metadata of the Python FastAPI Isolation Forest model. |
| GET | `/ai/predictions` | Paginated stored anomaly predictions. |
| POST | `/ai/detect-anomaly` | Scores a login telemetry feature vector and stores the prediction. |

## Reports, Audit Logs, Notifications, Settings

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/reports/:type/export?format=csv\|pdf` | Admin/Analyst | Types: `login-activity`, `failed-logins`, `security-incidents`, `anomaly-detection`, `monthly-summary`. |
| GET | `/audit-logs` | Super Admin | Paginated immutable audit trail. |
| GET | `/notifications` | Any | Current user and role notifications with unread count. |
| PATCH | `/notifications/:id/read` | Any | Mark single notification read. |
| PATCH | `/notifications/read-all` | Any | Mark all notifications read. |
| GET | `/settings` | Super Admin | Read system lockout and detection rule settings. |
| PUT | `/settings/:key` | Super Admin | Update a system setting JSON object. |

## Standard Error Response

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [{ "field": "email", "message": "Valid email is required." }]
  }
}
```

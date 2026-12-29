# CyberShield Threat Model

## Assets
Credentials, sessions, security events, alerts, audit records, AI inputs, and administrative settings.

## Trust boundaries
Browser-to-API, API-to-PostgreSQL, backend-to-AI service, and administrator-only operations. Treat all client and AI-service input as untrusted.

## Threats and mitigations
- Credential stuffing: rate limits and failed-login monitoring.
- Session theft: secure HttpOnly SameSite cookies, rotation, and revocation.
- Privilege escalation: server-side role and ownership checks on every protected endpoint.
- Malformed events: schema validation and payload limits.
- Audit tampering: restricted write access and traceable administrative actions.
- AI abuse: service authentication, timeouts, and input validation.

Anomaly scores are advisory and require human review for consequential decisions. Revisit this model when data sources, roles, or integrations change.
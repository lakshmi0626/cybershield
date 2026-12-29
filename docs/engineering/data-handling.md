# Data Handling Guidelines

Collect only data required for authentication, monitoring, investigation, and auditability. Never log passwords, access tokens, reset tokens, cookies, or signing keys. Redact sensitive headers and use environment-specific secret management.

Define retention periods for login events, security events, alerts, and audit records according to approved organizational policy and applicable law. Do not hard-code an unapproved retention period.

Use least-privilege service and database accounts. Restrict audit-log access and record administrative access where appropriate. Preserve required evidence during an incident while restricting further exposure.
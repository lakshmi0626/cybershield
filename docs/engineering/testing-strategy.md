# Testing Strategy

## Layers
1. Unit tests for validators, formatters, and detection rules.
2. Backend integration tests for authentication, authorization, models, and API contracts.
3. AI-service tests for schema validation, prediction shape, and malformed inputs.
4. Frontend tests for critical components and loading, error, and empty states.
5. End-to-end checks for login, event review, alert investigation, and audit history.

## Security scenarios
Test missing, expired, and revoked credentials; cross-user access; non-admin access to admin routes; malformed and oversized payloads; unavailable AI service; and database write failures.

Use isolated test data. Include focused regression tests with each bug fix and document tests that cannot run locally.
# Service health verification

Document readiness checks for frontend, backend, database, AI service, and realtime connections.

## Procedure

1. Confirm the current implementation and environment configuration.
2. Identify the responsible service and operational owner.
3. Validate the condition using non-production data where possible.
4. Record verified facts, assumptions, and follow-up actions.

## Safeguards

- Keep credentials and personal data out of routine logs.
- Use least-privilege access and explicit validation.
- Make failure states visible without exposing internal details.
- Preserve auditability for security-relevant actions.

## Checklist

- [ ] Scope and ownership are documented.
- [ ] Security and privacy implications are reviewed.
- [ ] Failure and recovery behavior are considered.
- [ ] Verification evidence is recorded.
- [ ] Operational limitations are stated.

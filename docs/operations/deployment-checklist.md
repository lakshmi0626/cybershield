# Deployment Checklist

## Before release
- [ ] Review PR and target branch.
- [ ] Run backend, frontend, and AI-service tests.
- [ ] Build all container images.
- [ ] Confirm environment variables are documented and secrets are externalized.
- [ ] Review database migrations and rollback implications.
- [ ] Verify health checks and service dependencies.

## Smoke tests
- [ ] Authenticate with a test account.
- [ ] Load dashboard data.
- [ ] Submit a test security event.
- [ ] Verify alert creation and audit history.
- [ ] Confirm safe handling when the AI service is unavailable.

If critical checks fail, stop rollout, preserve sanitized logs, restore the last known-good release, and verify database compatibility.
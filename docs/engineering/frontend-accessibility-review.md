# Frontend accessibility review checklist

Review keyboard access, focus management, semantics, chart alternatives, and manual checks.

## Review guidance

1. Inspect the current implementation before applying this guidance.
2. Identify the responsible code path and data owner.
3. Validate both expected behavior and denied/invalid cases in a non-production environment.
4. Record assumptions and limitations in the pull request.

## Safeguards

- Enforce security controls on the server; client-side presentation is not authorization.
- Validate untrusted input and bound request or payload sizes.
- Keep secrets and sensitive values out of logs and exported artifacts.
- Preserve compatibility with the deployed application and document operational impact.

## Checklist

- [ ] Scope and ownership are clear.
- [ ] Security and privacy risks are reviewed.
- [ ] Failure and recovery behavior are considered.
- [ ] Relevant automated tests or manual checks are identified.
- [ ] Test results are reported accurately; do not claim unrun checks passed.

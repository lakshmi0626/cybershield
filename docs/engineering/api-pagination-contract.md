# API pagination contract

Defines safe, consistent pagination expectations for list endpoints, including bounds, stable ordering, and invalid cursor handling.

## Implementation review

1. Check the existing route, middleware, and configuration before making changes.
2. Keep enforcement on the server; client-side checks are supplementary only.
3. Validate malformed, missing, oversized, and boundary-value inputs.
4. Ensure responses do not disclose secrets or unnecessary account details.
5. Document compatibility and rollout considerations.

## Verification checklist

- [ ] Expected requests are accepted.
- [ ] Invalid and unauthorized requests are rejected.
- [ ] Boundary conditions are covered by tests.
- [ ] Logs and responses avoid sensitive values.
- [ ] Operational behavior is documented.

This document is review guidance; confirm all behavior against the current implementation before relying on it.

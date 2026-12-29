# Authentication lifecycle

This guide describes the expected lifecycle around the application's JWT-backed authentication flow. Confirm implementation and environment configuration before changing production settings.

## Request lifecycle
1. The client submits credentials over HTTPS.
2. The API validates the request and verifies the stored password hash.
3. On success, the API issues the configured token and returns client-facing authentication data.
4. Authenticated requests send the token using the documented authorization header.
5. Authentication middleware validates the token before protected handlers run.
6. Logout and session-management operations should invalidate server-side session state where supported; clients should also discard local credentials.

## Operational safeguards
- Keep signing keys in a secret manager or deployment environment, never source control.
- Use separate keys for development, staging, and production.
- Rotate keys with a planned overlap strategy and invalidate compromised credentials promptly.
- Avoid logging passwords, raw tokens, reset tokens, or authorization headers.
- Return generic credential errors so account existence is not disclosed.

## Verification checklist
- [ ] Missing and malformed tokens are rejected.
- [ ] Expired tokens are rejected.
- [ ] Protected routes enforce the intended role.
- [ ] Logout/session revocation behavior is covered by integration tests.
- [ ] Logs redact authentication material.

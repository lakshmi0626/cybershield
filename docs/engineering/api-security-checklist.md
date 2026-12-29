# API Security Review Checklist

- [ ] Public and protected routes are explicitly identified.
- [ ] Authentication and server-side role/ownership checks are enforced.
- [ ] Expired and revoked sessions are rejected.
- [ ] Request bodies, query parameters, and path parameters are validated.
- [ ] Payload and pagination limits are enforced.
- [ ] Errors do not expose stack traces, secrets, or database details.
- [ ] Responses expose only required fields.
- [ ] Login, reset, and expensive endpoints have rate limits.
- [ ] Database access uses parameterized ORM operations.
- [ ] Logs redact passwords, tokens, cookies, and authorization headers.
- [ ] Security-relevant changes create audit records.
- [ ] Tests cover unauthenticated, forbidden, invalid, and boundary inputs.

Record endpoint, reviewer, date, test command, and unresolved risks in the pull request.
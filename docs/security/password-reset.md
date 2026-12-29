# Password reset security

Review reset-token generation, expiry, single-use semantics, abuse limits, and privacy-preserving responses.

## Review approach

1. Locate the relevant implementation, configuration, and existing tests.
2. Confirm the intended behavior with the service owner before changing defaults.
3. Check normal, boundary, malformed, and unauthorized cases.
4. Consider operational impact, backwards compatibility, and failure modes.
5. Record measured evidence rather than assuming the desired behavior is already implemented.

## Security and reliability notes

- Enforce controls server-side and validate all untrusted input.
- Bound input sizes and resource-intensive operations.
- Avoid exposing secrets, internal paths, or sensitive account details in responses and logs.
- Make failures observable while keeping client messages safe.
- Keep environment-specific values outside source control.

## Verification checklist

- [ ] Existing behavior and configuration have been inspected.
- [ ] Positive and negative cases are identified.
- [ ] Boundary conditions are covered.
- [ ] Operational risks and rollback considerations are documented.
- [ ] Test results are reported accurately.

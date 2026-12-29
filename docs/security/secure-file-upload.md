# Secure file upload review

Review file type validation, size limits, storage isolation, malware scanning options, and safe download authorization.

## Review procedure

1. Inspect the current code, deployment configuration, and existing operational procedures.
2. Identify the affected data, services, and responsible owners.
3. Validate expected behavior and failure cases in a non-production environment.
4. Check security, privacy, compatibility, and operational impact before rollout.
5. Record evidence, assumptions, and known limitations.

## Safeguards

- Apply least-privilege access and server-side validation.
- Keep secrets and unnecessary personal data out of source control and logs.
- Bound resource-intensive operations and make failures observable.
- Preserve a recovery path for changes that affect persistent data or service availability.
- Do not claim unverified controls or test results.

## Verification checklist

- [ ] Current implementation has been inspected.
- [ ] Positive, negative, and boundary cases are identified.
- [ ] Security and privacy implications are reviewed.
- [ ] Recovery and operational ownership are documented.
- [ ] Verification evidence is recorded accurately.

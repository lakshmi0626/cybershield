# AI model drift review

Describe monitoring input and score distributions, analyst feedback, drift investigation, and model promotion evidence.

## Operational review

1. Inspect the current implementation and its configured dependencies.
2. Identify the owner of the data and the service responsible for processing it.
3. Verify expected behavior and failure behavior in a non-production environment.
4. Check that retries and repeated requests cannot create unsafe duplicate effects.
5. Record observable signals and recovery criteria.

## Safety considerations

- Keep credentials, tokens, and unnecessary personal data out of logs.
- Apply server-side authorization to all sensitive operations.
- Validate untrusted inputs and bound payload sizes.
- Make degraded states visible rather than silently reporting success.
- Document limitations and avoid claiming unverified capabilities.

## Verification checklist

- [ ] Normal workflow is documented.
- [ ] Failure and recovery paths are identified.
- [ ] Authorization boundaries are reviewed.
- [ ] Relevant monitoring signals are listed.
- [ ] Tests or manual checks are specified and results recorded accurately.

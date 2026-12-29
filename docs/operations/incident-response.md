# Incident Response Runbook

## Workflow
1. Triage the alert and record its ID, account, source, and timestamps.
2. Validate it against login attempts, sessions, security events, and audit history.
3. Contain confirmed risk by revoking affected sessions and rotating exposed credentials under the approved policy.
4. Preserve sanitized evidence and document the investigation timeline.
5. Recover trusted access and monitor for recurrence.
6. Close with root cause, impact, actions, and follow-up owners.

## Severity
Critical: confirmed privileged compromise or sensitive-data exposure. High: credible targeted attack. Medium: suspicious activity needing investigation. Low: informational signal.

Never place passwords, tokens, or reset links in tickets. Communicate confirmed facts separately from hypotheses.
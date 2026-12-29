# Alert Triage Guide

Review alert type, severity, status, event time, affected user, source, and detection reason. Correlate failed and successful logins, new devices, unusual locations, repeated session failures, and privileged actions.

## Disposition
- Expected activity: document evidence and close as false positive.
- Suspicious but unconfirmed: keep open and gather correlated evidence.
- Confirmed threat: escalate using the incident-response runbook.

Record the hypothesis, supporting and contradictory evidence, actions, and final disposition. Review false-positive rates and tune thresholds using labeled events; an anomaly score is not proof of malicious intent.
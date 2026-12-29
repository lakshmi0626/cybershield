# AI Anomaly Detection Guidelines

Anomaly detection prioritizes activity for analyst review; it is not a definitive security verdict. Validate input types and required fields, keep feature definitions consistent, and exclude credentials and unnecessary personal data.

Evaluate precision, recall, false-positive rate, false-negative rate, and performance across event categories using held-out data. Document dataset limitations.

Use timeouts and bounded retries. Handle model unavailability safely, version model artifacts, record the model version used for each prediction, and monitor drift. Require human review for consequential actions. Document evidence and rollback plans for threshold changes.
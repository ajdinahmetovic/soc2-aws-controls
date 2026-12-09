# 5. Route findings through Security Hub

Status: accepted

## Context

GuardDuty, Config, Inspector and IAM Access Analyzer each emit findings. Separate alert rules per service duplicate filtering and produce duplicate notifications, since Security Hub already ingests all of them.

## Decision

- One EventBridge rule on `Security Hub Findings - Imported`, filtered on severity, `Workflow.Status = NEW` and `RecordState = ACTIVE`.
- One EventBridge rule on Config compliance changes to `NON_COMPLIANT` for `soc2-` rules. Config findings in Security Hub are MEDIUM by default and would be dropped by the severity filter.
- Delivery through a KMS-encrypted SNS topic. Email and Slack (AWS Chatbot) are optional subscribers.
- The Chatbot channel uses the `AWSDenyAll` guardrail. It is notification only.

## Consequences

- New finding sources need no alert changes once integrated with Security Hub.
- Suppressed or resolved findings in Security Hub stop alerting.
- Raw events are sent so AWS Chatbot can render them natively. Email subscribers receive JSON.

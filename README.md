# soc2-aws-controls

SOC 2 technical controls for an AWS account, defined in AWS CDK (TypeScript).

Status: in development.

## Scope

- AWS Config recorder with an encrypted, versioned delivery bucket
- Managed Config rules mapped to SOC 2 criteria. See [docs/controls.md](docs/controls.md).
- Security Hub with AWS Foundational Security Best Practices and CIS 3.0
- GuardDuty with S3 protection. Other protection plans are opt-in.
- Alerts for new HIGH and CRITICAL findings and non-compliant control rules, delivered to SNS, email and Slack
- Evidence CLI that exports compliance, findings and IAM state into a hashed bundle

## Requirements

- Node.js 24
- AWS CLI v2 with credentials for the target account
- Target account and region bootstrapped with `cdk bootstrap`
- Config service-linked role:

  ```sh
  aws iam create-service-linked-role --aws-service-name config.amazonaws.com
  ```

- No existing Config recorder, Security Hub or GuardDuty detector in the target region

## Usage

```sh
npm ci
npm test
npx cdk synth
npx cdk deploy
```

Context:

| Key | Default | |
|---|---|---|
| `alertEmails` | none | Comma-separated email subscribers |
| `slackWorkspaceId` | none | Authorized in the AWS Chatbot console |
| `slackChannelId` | none | |
| `minimumSeverity` | `HIGH` | `LOW`, `MEDIUM`, `HIGH` or `CRITICAL` |

```sh
npx cdk deploy -c alertEmails=secops@example.com -c slackWorkspaceId=T0123 -c slackChannelId=C0123
```

## Evidence

Read-only. Requires the `SecurityAudit` managed policy.

```sh
npm run evidence -- --region eu-central-1 --out evidence
```

```
evidence/<account>-<region>-<timestamp>/
  summary.md                       Rule status per SOC 2 criterion, open findings by severity
  config-compliance.json           Rule compliance and non-compliant resources
  securityhub-standards.json
  securityhub-open-findings.json
  guardduty-detectors.json
  cloudtrail-trails.json
  iam-credential-report.csv
  iam-password-policy.json
  iam-account-summary.json
  manifest.json                    SHA-256 per file
```

`--strict` exits 2 when any control rule is non-compliant.

| Script | |
|---|---|
| `npm run build` | Type check |
| `npm test` | Unit tests and cdk-nag |
| `npm run docs:controls` | Regenerate `docs/controls.md` |
| `npm run evidence` | Collect an evidence bundle |

## Layout

```
bin/app.ts                      CDK app, cdk-nag
lib/controls.ts                 Control catalog
lib/constructs/                 Config, rules, Security Hub, GuardDuty, alerts
tools/evidence/                 Evidence CLI
docs/adr/                       Architecture decision records
```

## Cost

Single account, single region, low resource count: roughly USD 5 to 15 per month. Main drivers are Config items recorded, Config rule evaluations and Security Hub control checks, all billed per item. GuardDuty and Security Hub include a 30-day free trial. Set `recordingFrequency: "DAILY"` on the recorder to reduce Config cost.

## License

Apache-2.0

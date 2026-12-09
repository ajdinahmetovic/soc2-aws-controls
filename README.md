# soc2-aws-controls

SOC 2 technical controls for an AWS account, defined in AWS CDK (TypeScript).

Status: in development.

## Scope

- AWS Config recorder with an encrypted, versioned delivery bucket
- Managed Config rules mapped to SOC 2 criteria. See [docs/controls.md](docs/controls.md).
- Security Hub with AWS Foundational Security Best Practices and CIS 3.0
- GuardDuty with S3 protection. Other protection plans are opt-in.
- Alerts for new HIGH and CRITICAL findings and non-compliant control rules, delivered to SNS, email and Slack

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

| Script | |
|---|---|
| `npm run build` | Type check |
| `npm test` | Unit tests and cdk-nag |
| `npm run docs:controls` | Regenerate `docs/controls.md` |

## Layout

```
bin/app.ts                      CDK app, cdk-nag
lib/controls.ts                 Control catalog
lib/constructs/                 Config, rules, Security Hub, GuardDuty, alerts
docs/adr/                       Architecture decision records
```

## Cost

Single account, single region, low resource count: roughly USD 5 to 15 per month. Main drivers are Config items recorded, Config rule evaluations and Security Hub control checks, all billed per item. GuardDuty and Security Hub include a 30-day free trial. Set `recordingFrequency: "DAILY"` on the recorder to reduce Config cost.

## License

Apache-2.0

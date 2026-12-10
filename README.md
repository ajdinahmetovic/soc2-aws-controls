# soc2-aws-controls

SOC 2 technical controls for an AWS account, defined in AWS CDK (TypeScript).

## Architecture

```mermaid
flowchart LR
  subgraph account["Account, one region"]
    recorder["Config recorder"] --> bucket[("Config bucket")]
    recorder --> rules["29 soc2- Config rules"]
    guardduty["GuardDuty"] --> hub["Security Hub<br/>FSBP, CIS 3.0"]
    analyzer["IAM Access Analyzer"] --> hub
    rules --> hub
    hub -- "HIGH, CRITICAL, NEW" --> events["EventBridge"]
    rules -- "NON_COMPLIANT" --> events
    events --> topic["SNS, KMS"]
  end
  topic --> slack["Slack"]
  topic --> email["Email"]
  cli["Evidence CLI"] -. "read-only" .-> account
  cli --> bundle[("Evidence bundle")]
```

## Scope

- AWS Config recorder with an encrypted, versioned delivery bucket
- Managed Config rules mapped to SOC 2 criteria. See [docs/controls.md](docs/controls.md).
- Security Hub with AWS Foundational Security Best Practices and CIS 3.0
- GuardDuty with S3 protection. Other protection plans are opt-in.
- IAM Access Analyzer, account zone of trust
- FSBP controls for disabled GuardDuty plans and Inspector are disabled with a reason. See [ADR 0007](docs/adr/0007-disable-controls-for-undeployed-services.md).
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

- No existing Config recorder, Security Hub or GuardDuty detector in the target region. Set `accessAnalyzer: false` in `bin/app.ts` if an account analyzer already exists.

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
| `slackWorkspaceId` | none | See [Slack](#slack) |
| `slackChannelId` | none | |
| `minimumSeverity` | `HIGH` | `LOW`, `MEDIUM`, `HIGH` or `CRITICAL` |

```sh
npx cdk deploy -c alertEmails=secops@example.com -c slackWorkspaceId=T0123 -c slackChannelId=C0123
```

## Slack

Delivered through Amazon Q Developer in chat applications (formerly AWS Chatbot). The workspace authorization is a one-time console step with no API.

1. Open https://console.aws.amazon.com/chatbot/, choose **Configure new client**, then **Slack**, and allow access to the workspace.
2. Copy the workspace ID (`T...`) from the console. Do not create a channel configuration there, the stack creates it.
3. Copy the channel ID (`C...`) from the channel details in Slack. For a private channel, run `/invite @Amazon Q` in it.
4. Deploy with `-c slackWorkspaceId=T... -c slackChannelId=C...`.

The channel guardrail is `AWSDenyAll`. Slack users cannot run AWS commands through it.

To test delivery end to end:

```sh
aws guardduty create-sample-findings --detector-id <id> --finding-types "CryptoCurrency:EC2/BitcoinTool.B!DNS"
```

## First deploy

Security Hub evaluates every control within the first hour. Each failing HIGH or CRITICAL control is a new finding and alerts once, so expect a burst of notifications on day one. After that only new findings and compliance changes alert. Suppress accepted findings in Security Hub to stop them alerting again.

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

## Teardown

```sh
npx cdk destroy
```

The Config bucket, its access log bucket and the SNS KMS key are retained. To remove them, empty both buckets with **Empty** in the S3 console (removes all object versions), delete them, then:

```sh
aws kms schedule-key-deletion --key-id <key-id> --pending-window-in-days 7
```

## Limits

- Single account, single region. Run one stack per region. Global IAM resources are recorded in every region by default, set `includeGlobalResourceTypes: false` on all but one.
- Does not work alongside AWS Control Tower. Enrolled accounts already have a Config recorder, and Security Hub and GuardDuty are usually managed by a delegated administrator. Organization support (conformance packs, Security Hub central configuration, GuardDuty auto-enable, aggregated evidence) is planned.
- Detective controls only. Preventive controls (SCPs, permission boundaries) and the policies and procedures SOC 2 requires are out of scope.
- Passing all rules does not make an account SOC 2 compliant. It produces part of the evidence an auditor asks for.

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

# soc2-aws-controls

SOC 2 technical controls for an AWS account, defined in AWS CDK (TypeScript).

Status: in development.

## Scope

- AWS Config recorder with an encrypted, versioned delivery bucket
- Managed Config rules mapped to SOC 2 criteria. See [docs/controls.md](docs/controls.md).

## Requirements

- Node.js 24
- AWS CLI v2 with credentials for the target account
- Target account and region bootstrapped with `cdk bootstrap`
- Config service-linked role:

  ```sh
  aws iam create-service-linked-role --aws-service-name config.amazonaws.com
  ```

- No existing Config recorder in the target region

## Usage

```sh
npm ci
npm test
npx cdk synth
npx cdk deploy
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
lib/constructs/                 Config recorder, rules
docs/adr/                       Architecture decision records
```

## License

Apache-2.0

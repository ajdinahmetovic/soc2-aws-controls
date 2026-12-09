# soc2-aws-controls

SOC 2 technical controls for an AWS account, defined in AWS CDK (TypeScript).

Status: in development.

## Requirements

- Node.js 24
- AWS CLI v2 with credentials for the target account
- Target account and region bootstrapped with `cdk bootstrap`

## Usage

```sh
npm ci
npm test
npx cdk synth
```

## Decisions

See [docs/adr](docs/adr).

## License

Apache-2.0

# 2. AWS CDK in TypeScript with cdk-nag

Status: accepted

## Context

Controls must be reviewable, testable and reproducible across accounts. Findings from static checks should fail the build, not surface after deployment.

## Decision

- AWS CDK v2 in TypeScript.
- cdk-nag `AwsSolutionsChecks` registered as a CDK validation plugin on the app. Acknowledgements are explicit and carry a reason.
- Vitest with CDK assertions for unit tests.
- tsx runs the app. TypeScript is used for type checking only.

## Consequences

- Synth fails on unacknowledged nag findings.
- No compiled output is committed or published. The repo is consumed as source.

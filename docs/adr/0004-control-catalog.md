# 4. Control catalog as single source of truth

Status: accepted

## Context

Auditors need a mapping from SOC 2 criteria to technical checks. A hand-maintained table drifts from what is deployed.

## Decision

`lib/controls.ts` defines each control: managed rule identifier, parameters and criteria. Config rules, rule descriptions and `docs/controls.md` are generated from it. A test fails when the document is stale.

## Consequences

- Adding a control is one entry in the catalog plus `npm run docs:controls`.
- Config rules do not support CloudFormation tags, so criteria are carried in the rule description.

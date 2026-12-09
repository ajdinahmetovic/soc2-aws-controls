# 6. Point-in-time evidence bundles

Status: accepted

## Context

Auditors sample control operation over the audit period. Console screenshots are slow to produce, hard to verify and not repeatable.

## Decision

- A read-only CLI in this repo, TypeScript with AWS SDK v3, collects evidence for one account and region.
- Output is a directory per run: raw JSON and CSV per source, `summary.md` mapped to SOC 2 criteria from the control catalog, and `manifest.json` with SHA-256 digests.
- Findings are reduced to fields relevant to audit. Full findings remain in Security Hub.
- The tool does not upload. Storage, retention and scheduling are left to the operator.
- The `SecurityAudit` managed policy covers every call.

## Consequences

- Runs are repeatable and can be scheduled monthly or before audit fieldwork.
- Digests detect modification of a bundle, not authenticity. Store bundles in a bucket with Object Lock for tamper evidence.
- Multi-account collection requires running once per account or adding an aggregator.

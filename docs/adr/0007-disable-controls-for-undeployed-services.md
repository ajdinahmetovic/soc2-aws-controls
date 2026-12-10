# 7. Disable controls for undeployed services

Status: accepted

## Context

FSBP includes controls that check whether each GuardDuty protection plan and Amazon Inspector are enabled. Most plans are disabled by default for cost (see the GuardDuty construct), and Inspector is not deployed. These controls fail on a fresh deploy and produce HIGH findings that alert on the stack itself. CIS 3.0 IAM.28 fails without an IAM Access Analyzer.

## Decision

- Disable in FSBP the controls for each GuardDuty plan that is disabled, derived from the detector configuration: GuardDuty.5 to GuardDuty.13 except GuardDuty.10 by default.
- Disable Inspector.1 to Inspector.4.
- Each disabled control carries a reason, visible in Security Hub.
- Deploy an account-level Access Analyzer. External access analysis is free. Opt out with `accessAnalyzer: false` when one already exists.
- Additional controls can be disabled through `securityHub.disabledControls`.

## Consequences

- A fresh deploy only alerts on findings about the account, not about the stack.
- Enabling a GuardDuty plan re-enables its controls on the next deploy.
- Disabled controls are a scoping decision an auditor will ask about. The reasons in Security Hub document it.
- Inspector controls stay disabled even if Inspector is enabled outside this stack. Inspector support is out of scope.

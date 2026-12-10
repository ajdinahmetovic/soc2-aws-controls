# Changelog

## 0.1.0 - 2026-12-10

### Added

- AWS Config recorder with an encrypted, versioned delivery bucket and access logging
- 29 managed Config rules mapped to SOC 2 criteria CC6.1, CC6.2, CC6.3, CC6.6, CC6.7, CC7.1, CC7.2 and A1.2
- Security Hub with AWS Foundational Security Best Practices v1.0.0 and CIS AWS Foundations Benchmark v3.0.0
- GuardDuty detector with configurable protection plans
- IAM Access Analyzer for the account
- FSBP controls for disabled GuardDuty plans and Inspector disabled with a reason
- Alerts for new HIGH and CRITICAL findings and non-compliant control rules through EventBridge, SNS, email and Slack
- Evidence CLI producing a bundle of compliance, findings and IAM state with a SHA-256 manifest
- cdk-nag AwsSolutions checks, Checkov and unit tests in CI

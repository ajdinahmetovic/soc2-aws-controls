# Controls

Generated from `lib/controls.ts` by `npm run docs:controls`. Do not edit.

## CC6.1 Logical access security and encryption

| Config rule | Managed rule | Check |
|---|---|---|
| `soc2-root-no-access-keys` | `IAM_ROOT_ACCESS_KEY_CHECK` | Root user has no access keys. |
| `soc2-root-mfa` | `ROOT_ACCOUNT_MFA_ENABLED` | Root user has MFA enabled. |
| `soc2-iam-user-mfa` | `IAM_USER_MFA_ENABLED` | IAM users have MFA enabled. |
| `soc2-iam-console-mfa` | `MFA_ENABLED_FOR_IAM_CONSOLE_ACCESS` | IAM users with console access have MFA enabled. |
| `soc2-iam-password-policy` | `IAM_PASSWORD_POLICY` | Account password policy meets minimum requirements. |
| `soc2-iam-access-keys-rotated` | `ACCESS_KEYS_ROTATED` | Access keys are rotated within 90 days. |
| `soc2-s3-encryption` | `S3_BUCKET_SERVER_SIDE_ENCRYPTION_ENABLED` | S3 buckets have default encryption. |
| `soc2-ebs-default-encryption` | `EC2_EBS_ENCRYPTION_BY_DEFAULT` | EBS encryption by default is enabled. |
| `soc2-ebs-encrypted-volumes` | `ENCRYPTED_VOLUMES` | Attached EBS volumes are encrypted. |
| `soc2-rds-storage-encrypted` | `RDS_STORAGE_ENCRYPTED` | RDS storage is encrypted. |
| `soc2-cloudtrail-encrypted` | `CLOUD_TRAIL_ENCRYPTION_ENABLED` | CloudTrail logs are encrypted with KMS. |
| `soc2-kms-key-not-pending-deletion` | `KMS_CMK_NOT_SCHEDULED_FOR_DELETION` | Customer managed KMS keys are not scheduled for deletion. |

## CC6.2 Credential issuance and removal

| Config rule | Managed rule | Check |
|---|---|---|
| `soc2-iam-unused-credentials` | `IAM_USER_UNUSED_CREDENTIALS_CHECK` | IAM credentials unused for 45 days are disabled. |

## CC6.3 Least privilege

| Config rule | Managed rule | Check |
|---|---|---|
| `soc2-iam-no-admin-policies` | `IAM_POLICY_NO_STATEMENTS_WITH_ADMIN_ACCESS` | Customer managed policies do not grant *:*. |

## CC6.6 Boundary protection

| Config rule | Managed rule | Check |
|---|---|---|
| `soc2-s3-account-public-access-block` | `S3_ACCOUNT_LEVEL_PUBLIC_ACCESS_BLOCKS_PERIODIC` | S3 account-level public access block is enabled. |
| `soc2-s3-bucket-public-access-block` | `S3_BUCKET_LEVEL_PUBLIC_ACCESS_PROHIBITED` | S3 buckets block public access. |
| `soc2-ec2-restricted-ssh` | `INCOMING_SSH_DISABLED` | Security groups do not allow SSH from 0.0.0.0/0. |
| `soc2-vpc-default-sg-closed` | `VPC_DEFAULT_SECURITY_GROUP_CLOSED` | Default security groups allow no traffic. |
| `soc2-rds-not-public` | `RDS_INSTANCE_PUBLIC_ACCESS_CHECK` | RDS instances are not publicly accessible. |
| `soc2-rds-snapshots-not-public` | `RDS_SNAPSHOTS_PUBLIC_PROHIBITED` | RDS snapshots are not public. |

## CC6.7 Data in transit

| Config rule | Managed rule | Check |
|---|---|---|
| `soc2-s3-tls-only` | `S3_BUCKET_SSL_REQUESTS_ONLY` | S3 bucket policies deny non-TLS requests. |

## CC7.1 Configuration and vulnerability detection

| Config rule | Managed rule | Check |
|---|---|---|
| `soc2-securityhub-enabled` | `SECURITYHUB_ENABLED` | Security Hub is enabled. |

## CC7.2 Security event monitoring

| Config rule | Managed rule | Check |
|---|---|---|
| `soc2-cloudtrail-multi-region` | `MULTI_REGION_CLOUD_TRAIL_ENABLED` | A multi-region CloudTrail trail is enabled. |
| `soc2-cloudtrail-log-validation` | `CLOUD_TRAIL_LOG_FILE_VALIDATION_ENABLED` | CloudTrail log file validation is enabled. |
| `soc2-guardduty-enabled` | `GUARDDUTY_ENABLED_CENTRALIZED` | GuardDuty is enabled. |
| `soc2-vpc-flow-logs` | `VPC_FLOW_LOGS_ENABLED` | VPC flow logs are enabled. |

## A1.2 Backup and recovery

| Config rule | Managed rule | Check |
|---|---|---|
| `soc2-rds-backup` | `DB_INSTANCE_BACKUP_ENABLED` | RDS automated backups are enabled. |
| `soc2-dynamodb-pitr` | `DYNAMODB_PITR_ENABLED` | DynamoDB point-in-time recovery is enabled. |
| `soc2-s3-versioning` | `S3_BUCKET_VERSIONING_ENABLED` | S3 buckets have versioning enabled. |

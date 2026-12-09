import { ManagedRuleIdentifiers as R } from "aws-cdk-lib/aws-config";

export const criteria = {
  "CC6.1": "Logical access security and encryption",
  "CC6.2": "Credential issuance and removal",
  "CC6.3": "Least privilege",
  "CC6.6": "Boundary protection",
  "CC6.7": "Data in transit",
  "CC7.1": "Configuration and vulnerability detection",
  "CC7.2": "Security event monitoring",
  "A1.2": "Backup and recovery",
} as const;

export type Criterion = keyof typeof criteria;

export interface Control {
  /** Rule name suffix. Deployed as `soc2-<id>`. */
  readonly id: string;
  readonly identifier: string;
  readonly criteria: readonly Criterion[];
  readonly description: string;
  readonly inputParameters?: Record<string, string>;
}

export const controls: readonly Control[] = [
  // CC6.1, CC6.2, CC6.3: identity
  { id: "root-no-access-keys", identifier: R.IAM_ROOT_ACCESS_KEY_CHECK, criteria: ["CC6.1"], description: "Root user has no access keys." },
  { id: "root-mfa", identifier: R.ROOT_ACCOUNT_MFA_ENABLED, criteria: ["CC6.1"], description: "Root user has MFA enabled." },
  { id: "iam-user-mfa", identifier: R.IAM_USER_MFA_ENABLED, criteria: ["CC6.1"], description: "IAM users have MFA enabled." },
  { id: "iam-console-mfa", identifier: R.MFA_ENABLED_FOR_IAM_CONSOLE_ACCESS, criteria: ["CC6.1"], description: "IAM users with console access have MFA enabled." },
  {
    id: "iam-password-policy",
    identifier: R.IAM_PASSWORD_POLICY,
    criteria: ["CC6.1"],
    description: "Account password policy meets minimum requirements.",
    inputParameters: {
      RequireUppercaseCharacters: "true",
      RequireLowercaseCharacters: "true",
      RequireSymbols: "true",
      RequireNumbers: "true",
      MinimumPasswordLength: "14",
      PasswordReusePrevention: "24",
      MaxPasswordAge: "90",
    },
  },
  { id: "iam-access-keys-rotated", identifier: R.ACCESS_KEYS_ROTATED, criteria: ["CC6.1"], description: "Access keys are rotated within 90 days.", inputParameters: { maxAccessKeyAge: "90" } },
  { id: "iam-unused-credentials", identifier: R.IAM_USER_UNUSED_CREDENTIALS_CHECK, criteria: ["CC6.2"], description: "IAM credentials unused for 45 days are disabled.", inputParameters: { maxCredentialUsageAge: "45" } },
  { id: "iam-no-admin-policies", identifier: R.IAM_POLICY_NO_STATEMENTS_WITH_ADMIN_ACCESS, criteria: ["CC6.3"], description: "Customer managed policies do not grant *:*." },

  // CC6.1: encryption at rest
  { id: "s3-encryption", identifier: R.S3_BUCKET_SERVER_SIDE_ENCRYPTION_ENABLED, criteria: ["CC6.1"], description: "S3 buckets have default encryption." },
  { id: "ebs-default-encryption", identifier: R.EC2_EBS_ENCRYPTION_BY_DEFAULT, criteria: ["CC6.1"], description: "EBS encryption by default is enabled." },
  { id: "ebs-encrypted-volumes", identifier: R.EBS_ENCRYPTED_VOLUMES, criteria: ["CC6.1"], description: "Attached EBS volumes are encrypted." },
  { id: "rds-storage-encrypted", identifier: R.RDS_STORAGE_ENCRYPTED, criteria: ["CC6.1"], description: "RDS storage is encrypted." },
  { id: "cloudtrail-encrypted", identifier: R.CLOUD_TRAIL_ENCRYPTION_ENABLED, criteria: ["CC6.1"], description: "CloudTrail logs are encrypted with KMS." },
  { id: "kms-key-not-pending-deletion", identifier: R.KMS_CMK_NOT_SCHEDULED_FOR_DELETION, criteria: ["CC6.1"], description: "Customer managed KMS keys are not scheduled for deletion." },

  // CC6.6, CC6.7: network and transport
  { id: "s3-account-public-access-block", identifier: R.S3_ACCOUNT_LEVEL_PUBLIC_ACCESS_BLOCKS_PERIODIC, criteria: ["CC6.6"], description: "S3 account-level public access block is enabled." },
  { id: "s3-bucket-public-access-block", identifier: R.S3_BUCKET_LEVEL_PUBLIC_ACCESS_PROHIBITED, criteria: ["CC6.6"], description: "S3 buckets block public access." },
  { id: "ec2-restricted-ssh", identifier: R.EC2_SECURITY_GROUPS_INCOMING_SSH_DISABLED, criteria: ["CC6.6"], description: "Security groups do not allow SSH from 0.0.0.0/0." },
  { id: "vpc-default-sg-closed", identifier: R.VPC_DEFAULT_SECURITY_GROUP_CLOSED, criteria: ["CC6.6"], description: "Default security groups allow no traffic." },
  { id: "rds-not-public", identifier: R.RDS_INSTANCE_PUBLIC_ACCESS_CHECK, criteria: ["CC6.6"], description: "RDS instances are not publicly accessible." },
  { id: "rds-snapshots-not-public", identifier: R.RDS_SNAPSHOTS_PUBLIC_PROHIBITED, criteria: ["CC6.6"], description: "RDS snapshots are not public." },
  { id: "s3-tls-only", identifier: R.S3_BUCKET_SSL_REQUESTS_ONLY, criteria: ["CC6.7"], description: "S3 bucket policies deny non-TLS requests." },

  // CC7.1, CC7.2: detection and monitoring
  { id: "cloudtrail-multi-region", identifier: R.CLOUDTRAIL_MULTI_REGION_ENABLED, criteria: ["CC7.2"], description: "A multi-region CloudTrail trail is enabled." },
  { id: "cloudtrail-log-validation", identifier: R.CLOUD_TRAIL_LOG_FILE_VALIDATION_ENABLED, criteria: ["CC7.2"], description: "CloudTrail log file validation is enabled." },
  { id: "guardduty-enabled", identifier: R.GUARDDUTY_ENABLED_CENTRALIZED, criteria: ["CC7.2"], description: "GuardDuty is enabled." },
  { id: "securityhub-enabled", identifier: R.SECURITYHUB_ENABLED, criteria: ["CC7.1"], description: "Security Hub is enabled." },
  { id: "vpc-flow-logs", identifier: R.VPC_FLOW_LOGS_ENABLED, criteria: ["CC7.2"], description: "VPC flow logs are enabled." },

  // A1.2: backup and recovery
  { id: "rds-backup", identifier: R.RDS_DB_INSTANCE_BACKUP_ENABLED, criteria: ["A1.2"], description: "RDS automated backups are enabled." },
  { id: "dynamodb-pitr", identifier: R.DYNAMODB_PITR_ENABLED, criteria: ["A1.2"], description: "DynamoDB point-in-time recovery is enabled." },
  { id: "s3-versioning", identifier: R.S3_BUCKET_VERSIONING_ENABLED, criteria: ["A1.2"], description: "S3 buckets have versioning enabled." },
];

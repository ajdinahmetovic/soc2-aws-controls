# 3. Config recorder uses the service-linked role

Status: accepted

## Context

The recorder needs an IAM role. A custom role with `AWS_ConfigRole` attached needs its own S3 write permissions and a cdk-nag acknowledgement for the managed policy. `AWSServiceRoleForConfig` is maintained by AWS and is the documented default.

## Decision

Reference `AWSServiceRoleForConfig` by ARN. Grant bucket access to `config.amazonaws.com` through the bucket policy, scoped with `AWS:SourceAccount`.

## Consequences

- The stack defines no IAM roles for Config.
- The service-linked role must exist before deployment. It is created once per account outside this stack.
- Only one recorder can exist per account and region. Accounts with an existing recorder must remove it or skip this construct.

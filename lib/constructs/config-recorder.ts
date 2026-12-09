import { Duration, RemovalPolicy, Stack, Validations } from "aws-cdk-lib";
import * as config from "aws-cdk-lib/aws-config";
import * as iam from "aws-cdk-lib/aws-iam";
import * as s3 from "aws-cdk-lib/aws-s3";
import { Construct } from "constructs";

export interface ConfigRecorderProps {
  /** Days to keep configuration history, snapshots and access logs. Default: 365. */
  readonly retentionDays?: number;
  /** Default: CONTINUOUS. DAILY lowers cost and delays detection. */
  readonly recordingFrequency?: "CONTINUOUS" | "DAILY";
  /** Record IAM and other global resources. Enable in one region only. Default: true. */
  readonly includeGlobalResourceTypes?: boolean;
}

/**
 * AWS Config recorder and delivery channel.
 * Uses the AWSServiceRoleForConfig service-linked role, which must exist before deployment.
 */
export class ConfigRecorder extends Construct {
  readonly bucket: s3.Bucket;
  readonly recorder: config.CfnConfigurationRecorder;
  readonly deliveryChannel: config.CfnDeliveryChannel;

  constructor(scope: Construct, id: string, props: ConfigRecorderProps = {}) {
    super(scope, id);

    const { account, partition } = Stack.of(this);
    const retention = Duration.days(props.retentionDays ?? 365);

    const accessLogs = new s3.Bucket(this, "AccessLogs", {
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
      enforceSSL: true,
      versioned: true,
      lifecycleRules: [{ expiration: retention, noncurrentVersionExpiration: Duration.days(30) }],
      removalPolicy: RemovalPolicy.RETAIN,
    });
    Validations.of(accessLogs).acknowledge({
      id: "AwsSolutions-S1",
      reason: "Server access log target bucket.",
    });
    (accessLogs.node.defaultChild as s3.CfnBucket).addMetadata("checkov", {
      skip: [{ id: "CKV_AWS_18", comment: "Server access log target bucket." }],
    });

    this.bucket = new s3.Bucket(this, "Bucket", {
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
      enforceSSL: true,
      versioned: true,
      serverAccessLogsBucket: accessLogs,
      serverAccessLogsPrefix: "config/",
      lifecycleRules: [{ expiration: retention, noncurrentVersionExpiration: Duration.days(30) }],
      removalPolicy: RemovalPolicy.RETAIN,
    });

    const configService = new iam.ServicePrincipal("config.amazonaws.com");
    const sameAccount = { StringEquals: { "AWS:SourceAccount": account } };

    this.bucket.addToResourcePolicy(
      new iam.PolicyStatement({
        principals: [configService],
        actions: ["s3:GetBucketAcl", "s3:ListBucket"],
        resources: [this.bucket.bucketArn],
        conditions: sameAccount,
      }),
    );
    this.bucket.addToResourcePolicy(
      new iam.PolicyStatement({
        principals: [configService],
        actions: ["s3:PutObject"],
        resources: [this.bucket.arnForObjects(`AWSLogs/${account}/Config/*`)],
        conditions: sameAccount,
      }),
    );

    this.recorder = new config.CfnConfigurationRecorder(this, "Recorder", {
      roleArn: `arn:${partition}:iam::${account}:role/aws-service-role/config.amazonaws.com/AWSServiceRoleForConfig`,
      recordingGroup: {
        allSupported: true,
        includeGlobalResourceTypes: props.includeGlobalResourceTypes ?? true,
      },
      recordingMode: { recordingFrequency: props.recordingFrequency ?? "CONTINUOUS" },
    });

    this.deliveryChannel = new config.CfnDeliveryChannel(this, "DeliveryChannel", {
      s3BucketName: this.bucket.bucketName,
      configSnapshotDeliveryProperties: { deliveryFrequency: "TwentyFour_Hours" },
    });
    this.deliveryChannel.addResourceDependency(this.recorder);
    if (this.bucket.policy) {
      this.deliveryChannel.node.addDependency(this.bucket.policy);
    }
  }
}

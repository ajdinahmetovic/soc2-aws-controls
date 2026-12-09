import { Match } from "aws-cdk-lib/assertions";
import { describe, expect, it } from "vitest";
import { synth } from "./helpers.js";

describe("ConfigRecorder", () => {
  const { template } = synth();

  it("records all supported resources continuously", () => {
    template.hasResourceProperties("AWS::Config::ConfigurationRecorder", {
      RoleARN: Match.objectLike({ "Fn::Join": Match.anyValue() }),
      RecordingGroup: { AllSupported: true, IncludeGlobalResourceTypes: true },
      RecordingMode: { RecordingFrequency: "CONTINUOUS" },
    });
  });

  it("delivers to a versioned, encrypted, private bucket", () => {
    template.hasResourceProperties("AWS::S3::Bucket", {
      VersioningConfiguration: { Status: "Enabled" },
      BucketEncryption: Match.objectLike({}),
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
      LoggingConfiguration: Match.objectLike({ LogFilePrefix: "config/" }),
    });
  });

  it("limits config service bucket access to this account", () => {
    const policies = template.findResources("AWS::S3::BucketPolicy");
    const statements = Object.values(policies).flatMap((p) => p.Properties.PolicyDocument.Statement);
    const configStatements = statements.filter((s) => s.Principal?.Service === "config.amazonaws.com");
    expect(configStatements).toHaveLength(2);
    for (const s of configStatements) {
      expect(s.Condition.StringEquals["AWS:SourceAccount"]).toBeDefined();
    }
  });

  it("does not make the delivery channel wait for the recorder", () => {
    const channel = Object.values(template.findResources("AWS::Config::DeliveryChannel"))[0];
    const recorderId = Object.keys(template.findResources("AWS::Config::ConfigurationRecorder"))[0];
    const policyId = Object.keys(template.findResources("AWS::S3::BucketPolicy")).find((id) => id.startsWith("ConfigBucketPolicy"));
    expect(channel?.DependsOn).not.toContain(recorderId);
    expect(channel?.DependsOn).toContain(policyId);
  });
});

import { CloudTrailClient, DescribeTrailsCommand, GetTrailStatusCommand } from "@aws-sdk/client-cloudtrail";
import { GetDetectorCommand, GuardDutyClient, ListDetectorsCommand } from "@aws-sdk/client-guardduty";
import { mockClient } from "aws-sdk-client-mock";
import { describe, expect, it } from "vitest";
import { collectCloudTrail } from "../../tools/evidence/collectors/cloud-trail.js";
import { collectGuardDuty } from "../../tools/evidence/collectors/guard-duty.js";

describe("collectGuardDuty", () => {
  it("records detector status and features", async () => {
    const gd = mockClient(GuardDutyClient);
    gd.on(ListDetectorsCommand).resolves({ DetectorIds: ["d1"] });
    gd.on(GetDetectorCommand).resolves({
      ServiceRole: "role",
      Status: "ENABLED",
      FindingPublishingFrequency: "FIFTEEN_MINUTES",
      Features: [{ Name: "S3_DATA_EVENTS", Status: "ENABLED" }],
    });

    const { artifacts } = await collectGuardDuty(new GuardDutyClient({}));
    const [detector] = JSON.parse(artifacts[0]!.body);
    expect(detector).toMatchObject({ id: "d1", status: "ENABLED", features: [{ name: "S3_DATA_EVENTS", status: "ENABLED" }] });
  });
});

describe("collectCloudTrail", () => {
  it("records trail configuration and logging status", async () => {
    const ct = mockClient(CloudTrailClient);
    ct.on(DescribeTrailsCommand).resolves({
      trailList: [{ TrailARN: "arn:trail", IsMultiRegionTrail: true, LogFileValidationEnabled: true, S3BucketName: "trail" }],
    });
    ct.on(GetTrailStatusCommand, { Name: "arn:trail" }).resolves({
      IsLogging: true,
      LatestDeliveryTime: new Date("2026-12-09T00:00:00Z"),
    });

    const { artifacts } = await collectCloudTrail(new CloudTrailClient({}));
    const [trail] = JSON.parse(artifacts[0]!.body);
    expect(trail).toMatchObject({
      arn: "arn:trail",
      multiRegion: true,
      logFileValidation: true,
      isLogging: true,
      latestDeliveryTime: "2026-12-09T00:00:00.000Z",
    });
  });
});

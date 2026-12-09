import { type CloudTrailClient, DescribeTrailsCommand, GetTrailStatusCommand } from "@aws-sdk/client-cloudtrail";
import { type Artifact, json } from "../bundle.js";

export async function collectCloudTrail(client: CloudTrailClient): Promise<{ artifacts: Artifact[] }> {
  const { trailList = [] } = await client.send(new DescribeTrailsCommand({ includeShadowTrails: true }));

  const trails = [];
  for (const t of trailList) {
    const status = await client.send(new GetTrailStatusCommand({ Name: t.TrailARN }));
    trails.push({
      arn: t.TrailARN,
      homeRegion: t.HomeRegion,
      multiRegion: t.IsMultiRegionTrail,
      organization: t.IsOrganizationTrail,
      logFileValidation: t.LogFileValidationEnabled,
      kmsKeyId: t.KmsKeyId ?? null,
      s3Bucket: t.S3BucketName,
      isLogging: status.IsLogging,
      latestDeliveryTime: status.LatestDeliveryTime?.toISOString() ?? null,
      latestDeliveryError: status.LatestDeliveryError ?? null,
    });
  }
  return { artifacts: [json("cloudtrail-trails.json", trails)] };
}

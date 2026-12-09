import { GetDetectorCommand, type GuardDutyClient, paginateListDetectors } from "@aws-sdk/client-guardduty";
import { type Artifact, json } from "../bundle.js";

export async function collectGuardDuty(client: GuardDutyClient): Promise<{ artifacts: Artifact[] }> {
  const detectors = [];
  for await (const page of paginateListDetectors({ client }, {})) {
    for (const id of page.DetectorIds ?? []) {
      const d = await client.send(new GetDetectorCommand({ DetectorId: id }));
      detectors.push({
        id,
        status: d.Status,
        findingPublishingFrequency: d.FindingPublishingFrequency,
        features: (d.Features ?? []).map((f) => ({ name: f.Name, status: f.Status })),
        updatedAt: d.UpdatedAt,
      });
    }
  }
  return { artifacts: [json("guardduty-detectors.json", detectors)] };
}

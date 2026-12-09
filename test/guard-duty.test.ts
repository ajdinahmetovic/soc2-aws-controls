import { Match } from "aws-cdk-lib/assertions";
import { describe, it } from "vitest";
import { synth } from "./helpers.js";

describe("GuardDuty", () => {
  const { template } = synth();

  it("enables the detector with S3 protection only", () => {
    template.hasResourceProperties("AWS::GuardDuty::Detector", {
      Enable: true,
      FindingPublishingFrequency: "FIFTEEN_MINUTES",
      Features: Match.arrayWith([
        { Name: "S3_DATA_EVENTS", Status: "ENABLED" },
        { Name: "EKS_AUDIT_LOGS", Status: "DISABLED" },
        { Name: "RUNTIME_MONITORING", Status: "DISABLED" },
      ]),
    });
  });
});

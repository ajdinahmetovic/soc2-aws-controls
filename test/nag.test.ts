import { Stack } from "aws-cdk-lib";
import { Bucket } from "aws-cdk-lib/aws-s3";
import { describe, expect, it } from "vitest";
import { Soc2ControlsStack } from "../lib/soc2-controls-stack.js";
import { newApp, synthWithNag } from "./helpers.js";

describe("cdk-nag", () => {
  it("passes on Soc2ControlsStack", () => {
    const app = newApp();
    new Soc2ControlsStack(app, "Test");
    expect(synthWithNag(app)).not.toThrow();
  });

  it("passes with email and Slack alerts", () => {
    const app = newApp();
    new Soc2ControlsStack(app, "Test", {
      alerts: { emails: ["secops@example.com"], slack: { workspaceId: "T00000000", channelId: "C00000000" } },
    });
    expect(synthWithNag(app)).not.toThrow();
  });

  it("fails synth on a violation", () => {
    const app = newApp();
    new Bucket(new Stack(app, "Bad"), "Bucket");
    expect(synthWithNag(app)).toThrow();
  });
});

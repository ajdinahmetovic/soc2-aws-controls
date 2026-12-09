import { Match, Template } from "aws-cdk-lib/assertions";
import { describe, expect, it } from "vitest";
import { Soc2ControlsStack } from "../lib/soc2-controls-stack.js";
import { newApp, synth } from "./helpers.js";

describe("FindingAlerts", () => {
  const { template } = synth();

  it("encrypts the topic with a rotating key", () => {
    template.hasResourceProperties("AWS::KMS::Key", { EnableKeyRotation: true });
    template.hasResourceProperties("AWS::SNS::Topic", { KmsMasterKeyId: Match.anyValue() });
  });

  it("alerts on new HIGH and CRITICAL Security Hub findings", () => {
    template.hasResourceProperties("AWS::Events::Rule", {
      EventPattern: {
        source: ["aws.securityhub"],
        detail: { findings: { Severity: { Label: ["HIGH", "CRITICAL"] }, Workflow: { Status: ["NEW"] } } },
      },
    });
  });

  it("alerts on non-compliant soc2 rules", () => {
    template.hasResourceProperties("AWS::Events::Rule", {
      EventPattern: {
        source: ["aws.config"],
        detail: { configRuleName: [{ prefix: "soc2-" }], newEvaluationResult: { complianceType: ["NON_COMPLIANT"] } },
      },
    });
  });

  it("honours minimum severity and email subscriptions", () => {
    const stack = new Soc2ControlsStack(newApp(), "Custom", {
      alerts: { minimumSeverity: "MEDIUM", emails: ["secops@example.com"] },
    });
    const custom = Template.fromStack(stack);
    custom.hasResourceProperties("AWS::Events::Rule", {
      EventPattern: Match.objectLike({ detail: { findings: Match.objectLike({ Severity: { Label: ["MEDIUM", "HIGH", "CRITICAL"] } }) } }),
    });
    custom.hasResourceProperties("AWS::SNS::Subscription", { Protocol: "email", Endpoint: "secops@example.com" });
  });

  it("adds a notification-only Slack channel when configured", () => {
    const stack = new Soc2ControlsStack(newApp(), "Slack", {
      alerts: { slack: { workspaceId: "T00000000", channelId: "C00000000" } },
    });
    const custom = Template.fromStack(stack);
    custom.hasResourceProperties("AWS::Chatbot::SlackChannelConfiguration", {
      SlackWorkspaceId: "T00000000",
      SlackChannelId: "C00000000",
      LoggingLevel: "ERROR",
      GuardrailPolicies: [Match.objectLike({ "Fn::Join": Match.arrayWith([Match.arrayWith([":iam::aws:policy/AWSDenyAll"])]) })],
    });
  });

  it("omits Slack by default", () => {
    template.resourceCountIs("AWS::Chatbot::SlackChannelConfiguration", 0);
  });

  it("rejects an unknown minimum severity", () => {
    expect(() => new Soc2ControlsStack(newApp(), "Bad", { alerts: { minimumSeverity: "SEVERE" as never } })).toThrow(
      /minimumSeverity/,
    );
  });
});

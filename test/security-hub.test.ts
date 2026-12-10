import { describe, expect, it } from "vitest";
import { Soc2ControlsStack } from "../lib/soc2-controls-stack.js";
import { Template } from "aws-cdk-lib/assertions";
import { newApp, synth } from "./helpers.js";

function disabledControls(template: Template, standard: string): string[] {
  const resource = Object.values(template.findResources("AWS::SecurityHub::Standard")).find((s) =>
    JSON.stringify(s.Properties.StandardsArn).includes(standard),
  );
  const controls: { StandardsControlArn: unknown }[] = resource?.Properties.DisabledStandardsControls ?? [];
  return controls.map((c) => JSON.stringify(c.StandardsControlArn).match(/\/([A-Za-z0-9]+\.\d+)"/)?.[1] ?? "").sort();
}

describe("SecurityHub", () => {
  const { template } = synth();

  it("enables the hub without default standards", () => {
    template.hasResourceProperties("AWS::SecurityHub::Hub", {
      EnableDefaultStandards: false,
      ControlFindingGenerator: "SECURITY_CONTROL",
    });
  });

  it("enables FSBP and CIS 3.0 after the hub", () => {
    const hubId = Object.keys(template.findResources("AWS::SecurityHub::Hub"))[0];
    const standards = Object.values(template.findResources("AWS::SecurityHub::Standard"));
    const arns = standards.map((s) => JSON.stringify(s.Properties.StandardsArn));
    expect(arns.some((a) => a.includes("aws-foundational-security-best-practices/v/1.0.0"))).toBe(true);
    expect(arns.some((a) => a.includes("cis-aws-foundations-benchmark/v/3.0.0"))).toBe(true);
    for (const s of standards) expect(s.DependsOn).toContain(hubId);
  });

  it("enables the hub after the config recorder and delivery channel", () => {
    const hub = Object.values(template.findResources("AWS::SecurityHub::Hub"))[0];
    const ids = ["AWS::Config::ConfigurationRecorder", "AWS::Config::DeliveryChannel"].map(
      (type) => Object.keys(template.findResources(type))[0],
    );
    expect(hub?.DependsOn).toEqual(expect.arrayContaining(ids));
  });

  it("disables FSBP controls for disabled GuardDuty plans and Inspector", () => {
    expect(disabledControls(template, "aws-foundational-security-best-practices")).toEqual(
      [
        "GuardDuty.5",
        "GuardDuty.6",
        "GuardDuty.7",
        "GuardDuty.8",
        "GuardDuty.9",
        "GuardDuty.11",
        "GuardDuty.12",
        "GuardDuty.13",
        "Inspector.1",
        "Inspector.2",
        "Inspector.3",
        "Inspector.4",
      ].sort(),
    );
    expect(disabledControls(template, "cis-aws-foundations-benchmark")).toEqual([]);
  });

  it("keeps controls enabled for enabled GuardDuty plans", () => {
    const stack = new Soc2ControlsStack(newApp(), "Test", { guardDuty: { features: ["S3_DATA_EVENTS", "RDS_LOGIN_EVENTS"] } });
    const disabled = disabledControls(Template.fromStack(stack), "aws-foundational-security-best-practices");
    expect(disabled).not.toContain("GuardDuty.9");
    expect(disabled).not.toContain("GuardDuty.10");
  });

  it("creates an account access analyzer unless disabled", () => {
    template.resourceCountIs("AWS::AccessAnalyzer::Analyzer", 1);
    template.hasResourceProperties("AWS::AccessAnalyzer::Analyzer", { Type: "ACCOUNT" });
    const stack = new Soc2ControlsStack(newApp(), "Test", { accessAnalyzer: false });
    Template.fromStack(stack).resourceCountIs("AWS::AccessAnalyzer::Analyzer", 0);
  });
});

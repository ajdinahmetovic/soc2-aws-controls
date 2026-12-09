import { describe, expect, it } from "vitest";
import { synth } from "./helpers.js";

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
});

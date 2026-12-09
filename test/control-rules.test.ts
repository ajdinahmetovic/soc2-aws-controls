import { describe, expect, it } from "vitest";
import { controls, criteria } from "../lib/controls.js";
import { synth } from "./helpers.js";

describe("controls", () => {
  it("have unique ids", () => {
    const ids = controls.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("map to at least one known criterion", () => {
    for (const c of controls) {
      expect(c.criteria.length).toBeGreaterThan(0);
      for (const cc of c.criteria) expect(criteria).toHaveProperty(cc);
    }
  });
});

describe("ControlRules", () => {
  const { template } = synth();
  const rules = template.findResources("AWS::Config::ConfigRule");
  const recorderId = Object.keys(template.findResources("AWS::Config::ConfigurationRecorder"))[0];

  it("deploys one rule per control", () => {
    expect(Object.keys(rules)).toHaveLength(controls.length);
    for (const c of controls) {
      template.hasResourceProperties("AWS::Config::ConfigRule", {
        ConfigRuleName: `soc2-${c.id}`,
        Source: { Owner: "AWS", SourceIdentifier: c.identifier },
      });
    }
  });

  it("creates every rule after the recorder", () => {
    for (const rule of Object.values(rules)) {
      expect(rule.DependsOn).toContain(recorderId);
    }
  });

  it("prefixes descriptions with criteria", () => {
    for (const c of controls) {
      template.hasResourceProperties("AWS::Config::ConfigRule", {
        ConfigRuleName: `soc2-${c.id}`,
        Description: `[${c.criteria.join(", ")}] ${c.description}`,
      });
    }
  });
});

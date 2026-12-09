import { describe, expect, it } from "vitest";
import type { Control } from "../../lib/controls.js";
import { renderSummary } from "../../tools/evidence/summary.js";

const metadata = {
  account: "111111111111",
  region: "eu-central-1",
  principal: "arn:aws:sts::111111111111:assumed-role/Auditor/session",
  collectedAt: "2026-12-09T12:00:00.000Z",
  tool: "soc2-aws-controls@0.0.0",
};

const controls: Control[] = [
  { id: "root-mfa", identifier: "ROOT_ACCOUNT_MFA_ENABLED", criteria: ["CC6.1"], description: "" },
  { id: "s3-versioning", identifier: "S3_BUCKET_VERSIONING_ENABLED", criteria: ["A1.2"], description: "" },
  { id: "vpc-flow-logs", identifier: "VPC_FLOW_LOGS_ENABLED", criteria: ["CC7.2"], description: "" },
];

describe("renderSummary", () => {
  const md = renderSummary(
    metadata,
    controls,
    [
      { rule: "soc2-root-mfa", compliance: "COMPLIANT", nonCompliant: [] },
      { rule: "soc2-s3-versioning", compliance: "NON_COMPLIANT", nonCompliant: [{ type: "AWS::S3::Bucket", id: "a" }] },
    ],
    [
      { id: "1", title: "", severity: "HIGH", product: "", workflow: "NEW", resources: [] },
      { id: "2", title: "", severity: "HIGH", product: "", workflow: "NEW", resources: [] },
    ],
    "soc2-",
  );

  it("lists rules in criteria order with status", () => {
    const rows = md.split("\n").filter((l) => l.includes("`soc2-"));
    expect(rows).toEqual([
      "| CC6.1 | `soc2-root-mfa` | COMPLIANT | 0 |",
      "| CC7.2 | `soc2-vpc-flow-logs` | NOT_DEPLOYED | - |",
      "| A1.2 | `soc2-s3-versioning` | NON_COMPLIANT | 1 |",
    ]);
  });

  it("counts open findings by severity", () => {
    expect(md).toContain("| HIGH | 2 |");
    expect(md).toContain("| CRITICAL | 0 |");
  });

  it("marks security hub as not enabled", () => {
    const disabled = renderSummary(metadata, controls, [], null, "soc2-");
    expect(disabled).toContain("Not enabled in this region.");
    expect(disabled).not.toContain("| CRITICAL |");
  });

  it("includes bundle metadata", () => {
    expect(md).toContain("| Account | 111111111111 |");
  });
});

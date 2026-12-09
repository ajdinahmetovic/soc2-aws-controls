import { type Control, criteria, type Criterion } from "../../lib/controls.js";
import type { BundleMetadata } from "./bundle.js";
import type { RuleCompliance } from "./collectors/config.js";
import type { OpenFinding } from "./collectors/security-hub.js";

const severityOrder = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFORMATIONAL"];

export function renderSummary(
  metadata: BundleMetadata,
  controls: readonly Control[],
  rules: readonly RuleCompliance[],
  findings: readonly OpenFinding[] | null,
  prefix: string,
): string {
  const byRule = new Map(rules.map((r) => [r.rule, r]));
  const lines = [
    "# SOC 2 evidence summary",
    "",
    "| | |",
    "|---|---|",
    `| Account | ${metadata.account} |`,
    `| Region | ${metadata.region} |`,
    `| Collected | ${metadata.collectedAt} |`,
    `| Principal | ${metadata.principal} |`,
    `| Tool | ${metadata.tool} |`,
    "",
    "## Config rules",
    "",
    "| Criterion | Rule | Status | Non-compliant |",
    "|---|---|---|---|",
  ];

  for (const cc of Object.keys(criteria) as Criterion[]) {
    for (const control of controls.filter((c) => c.criteria.includes(cc))) {
      const name = `${prefix}${control.id}`;
      const result = byRule.get(name);
      lines.push(`| ${cc} | \`${name}\` | ${result?.compliance ?? "NOT_DEPLOYED"} | ${result?.nonCompliant.length ?? "-"} |`);
    }
  }

  lines.push("", "## Security Hub open findings", "");
  if (findings === null) {
    lines.push("Not enabled in this region.");
  } else {
    const counts = new Map<string, number>();
    for (const f of findings) counts.set(f.severity, (counts.get(f.severity) ?? 0) + 1);
    lines.push("| Severity | Count |", "|---|---|");
    for (const severity of severityOrder) lines.push(`| ${severity} | ${counts.get(severity) ?? 0} |`);
  }

  lines.push("", "File digests are in `manifest.json`.", "");
  return lines.join("\n");
}

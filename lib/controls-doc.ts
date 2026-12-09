import { controls, criteria, type Criterion } from "./controls.js";

export function renderControlsDoc(): string {
  const lines = [
    "# Controls",
    "",
    "Generated from `lib/controls.ts` by `npm run docs:controls`. Do not edit.",
    "",
  ];

  for (const [cc, title] of Object.entries(criteria) as [Criterion, string][]) {
    const mapped = controls.filter((c) => c.criteria.includes(cc));
    if (mapped.length === 0) continue;
    lines.push(`## ${cc} ${title}`, "", "| Config rule | Managed rule | Check |", "|---|---|---|");
    for (const c of mapped) {
      lines.push(`| \`soc2-${c.id}\` | \`${c.identifier}\` | ${c.description} |`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

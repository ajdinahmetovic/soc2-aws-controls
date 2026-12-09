import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { collectEvidence } from "./collect.js";

const usage = `Usage: npm run evidence -- [options]

  --region <region>   AWS region. Default: SDK default chain
  --out <dir>         Output directory. Default: evidence
  --prefix <prefix>   Config rule prefix. Default: soc2-
  --strict            Exit 2 when any rule is NON_COMPLIANT
  -h, --help
`;

const { values } = parseArgs({
  options: {
    region: { type: "string" },
    out: { type: "string", default: "evidence" },
    prefix: { type: "string", default: "soc2-" },
    strict: { type: "boolean", default: false },
    help: { type: "boolean", short: "h", default: false },
  },
});

if (values.help) {
  process.stdout.write(usage);
  process.exit(0);
}

const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));

const result = await collectEvidence({
  ...(values.region && { region: values.region }),
  out: values.out,
  prefix: values.prefix,
  tool: `${pkg.name}@${pkg.version}`,
}).catch((err: Error) => {
  process.stderr.write(`error: ${err.name}: ${err.message}\n`);
  process.exit(1);
});

const nonCompliant = result.rules.filter((r) => r.compliance === "NON_COMPLIANT");
process.stdout.write(`${result.dir}\n${result.manifest.files.length} files, ${nonCompliant.length} non-compliant rules\n`);

if (values.strict && nonCompliant.length > 0) process.exit(2);

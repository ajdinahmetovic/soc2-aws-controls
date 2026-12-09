import { CloudTrailClient } from "@aws-sdk/client-cloudtrail";
import { ConfigServiceClient } from "@aws-sdk/client-config-service";
import { GuardDutyClient } from "@aws-sdk/client-guardduty";
import { IAMClient } from "@aws-sdk/client-iam";
import { SecurityHubClient } from "@aws-sdk/client-securityhub";
import { GetCallerIdentityCommand, STSClient } from "@aws-sdk/client-sts";
import { join } from "node:path";
import { controls } from "../../lib/controls.js";
import { type BundleMetadata, type Manifest, writeBundle } from "./bundle.js";
import { collectCloudTrail } from "./collectors/cloud-trail.js";
import { collectConfigCompliance, type RuleCompliance } from "./collectors/config.js";
import { collectGuardDuty } from "./collectors/guard-duty.js";
import { collectIam, type IamOptions } from "./collectors/iam.js";
import { collectSecurityHub } from "./collectors/security-hub.js";
import { renderSummary } from "./summary.js";

export interface CollectOptions {
  readonly region?: string;
  readonly out: string;
  readonly prefix: string;
  readonly tool: string;
  readonly now?: Date;
  readonly iam?: IamOptions;
}

export interface CollectResult {
  readonly dir: string;
  readonly manifest: Manifest;
  readonly rules: readonly RuleCompliance[];
}

export async function collectEvidence(options: CollectOptions): Promise<CollectResult> {
  const config = options.region ? { region: options.region } : {};
  const sts = new STSClient(config);
  const region = await sts.config.region();
  const identity = await sts.send(new GetCallerIdentityCommand({}));

  const metadata: BundleMetadata = {
    account: identity.Account ?? "unknown",
    region,
    principal: identity.Arn ?? "unknown",
    collectedAt: (options.now ?? new Date()).toISOString(),
    tool: options.tool,
  };

  const [configResult, hub, guardDuty, cloudTrail, iam] = await Promise.all([
    collectConfigCompliance(new ConfigServiceClient(config), options.prefix),
    collectSecurityHub(new SecurityHubClient(config)),
    collectGuardDuty(new GuardDutyClient(config)),
    collectCloudTrail(new CloudTrailClient(config)),
    collectIam(new IAMClient(config), options.iam),
  ]);

  const summary = renderSummary(metadata, controls, configResult.rules, hub.findings, options.prefix);
  const stamp = metadata.collectedAt.replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const dir = join(options.out, `${metadata.account}-${region}-${stamp}`);

  const manifest = await writeBundle(dir, metadata, [
    ...configResult.artifacts,
    ...hub.artifacts,
    ...guardDuty.artifacts,
    ...cloudTrail.artifacts,
    ...iam.artifacts,
    { name: "summary.md", body: summary },
  ]);

  return { dir, manifest, rules: configResult.rules };
}

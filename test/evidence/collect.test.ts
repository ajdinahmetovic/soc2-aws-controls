import { CloudTrailClient, DescribeTrailsCommand } from "@aws-sdk/client-cloudtrail";
import {
  ConfigServiceClient,
  DescribeComplianceByConfigRuleCommand,
} from "@aws-sdk/client-config-service";
import { GuardDutyClient, ListDetectorsCommand } from "@aws-sdk/client-guardduty";
import {
  GenerateCredentialReportCommand,
  GetAccountPasswordPolicyCommand,
  GetAccountSummaryCommand,
  GetCredentialReportCommand,
  IAMClient,
} from "@aws-sdk/client-iam";
import { GetEnabledStandardsCommand, GetFindingsCommand, SecurityHubClient } from "@aws-sdk/client-securityhub";
import { GetCallerIdentityCommand, STSClient } from "@aws-sdk/client-sts";
import { mockClient } from "aws-sdk-client-mock";
import { mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { collectEvidence } from "../../tools/evidence/collect.js";

describe("collectEvidence", () => {
  it("writes a complete bundle", async () => {
    mockClient(STSClient)
      .on(GetCallerIdentityCommand)
      .resolves({ Account: "111111111111", Arn: "arn:aws:sts::111111111111:assumed-role/Auditor/s" });
    mockClient(ConfigServiceClient).on(DescribeComplianceByConfigRuleCommand).resolves({ ComplianceByConfigRules: [] });
    const hub = mockClient(SecurityHubClient);
    hub.on(GetEnabledStandardsCommand).resolves({});
    hub.on(GetFindingsCommand).resolves({ Findings: [] });
    mockClient(GuardDutyClient).on(ListDetectorsCommand).resolves({ DetectorIds: [] });
    mockClient(CloudTrailClient).on(DescribeTrailsCommand).resolves({ trailList: [] });
    const iam = mockClient(IAMClient);
    iam.on(GenerateCredentialReportCommand).resolves({ State: "COMPLETE" });
    iam.on(GetCredentialReportCommand).resolves({ Content: new TextEncoder().encode("user\n") });
    iam.on(GetAccountPasswordPolicyCommand).resolves({});
    iam.on(GetAccountSummaryCommand).resolves({});

    const out = await mkdtemp(join(tmpdir(), "evidence-"));
    const { dir, manifest } = await collectEvidence({
      region: "eu-central-1",
      out,
      prefix: "soc2-",
      tool: "test",
      now: new Date("2026-12-09T12:34:56.789Z"),
      iam: { pollIntervalMs: 0 },
    });

    expect(dir).toBe(join(out, "111111111111-eu-central-1-20261209T123456Z"));
    expect((await readdir(dir)).sort()).toEqual([
      "cloudtrail-trails.json",
      "config-compliance.json",
      "guardduty-detectors.json",
      "iam-account-summary.json",
      "iam-credential-report.csv",
      "iam-password-policy.json",
      "manifest.json",
      "securityhub-open-findings.json",
      "securityhub-standards.json",
      "summary.md",
    ]);
    expect(manifest.files).toHaveLength(9);
  });
});

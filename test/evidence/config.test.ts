import {
  ConfigServiceClient,
  DescribeComplianceByConfigRuleCommand,
  GetComplianceDetailsByConfigRuleCommand,
} from "@aws-sdk/client-config-service";
import { mockClient } from "aws-sdk-client-mock";
import { beforeEach, describe, expect, it } from "vitest";
import { collectConfigCompliance } from "../../tools/evidence/collectors/config.js";

const config = mockClient(ConfigServiceClient);

describe("collectConfigCompliance", () => {
  beforeEach(() => config.reset());

  it("collects prefixed rules across pages with non-compliant resources", async () => {
    config
      .on(DescribeComplianceByConfigRuleCommand)
      .resolvesOnce({
        ComplianceByConfigRules: [
          { ConfigRuleName: "soc2-s3-versioning", Compliance: { ComplianceType: "NON_COMPLIANT" } },
          { ConfigRuleName: "other-rule", Compliance: { ComplianceType: "NON_COMPLIANT" } },
        ],
        NextToken: "page2",
      })
      .resolvesOnce({
        ComplianceByConfigRules: [{ ConfigRuleName: "soc2-root-mfa", Compliance: { ComplianceType: "COMPLIANT" } }],
      });
    config.on(GetComplianceDetailsByConfigRuleCommand, { ConfigRuleName: "soc2-s3-versioning" }).resolves({
      EvaluationResults: [
        {
          EvaluationResultIdentifier: {
            EvaluationResultQualifier: { ResourceType: "AWS::S3::Bucket", ResourceId: "logs" },
          },
          ResultRecordedTime: new Date("2026-12-01T00:00:00Z"),
        },
      ],
    });

    const { rules, artifacts } = await collectConfigCompliance(new ConfigServiceClient({}), "soc2-");

    expect(rules).toEqual([
      { rule: "soc2-root-mfa", compliance: "COMPLIANT", nonCompliant: [] },
      {
        rule: "soc2-s3-versioning",
        compliance: "NON_COMPLIANT",
        nonCompliant: [{ type: "AWS::S3::Bucket", id: "logs", recordedAt: "2026-12-01T00:00:00.000Z" }],
      },
    ]);
    expect(config.commandCalls(GetComplianceDetailsByConfigRuleCommand)).toHaveLength(1);
    expect(artifacts.map((a) => a.name)).toEqual(["config-compliance.json"]);
  });
});

import {
  type AwsSecurityFinding,
  GetEnabledStandardsCommand,
  GetFindingsCommand,
  SecurityHubClient,
  type SeverityLabel,
} from "@aws-sdk/client-securityhub";
import { mockClient } from "aws-sdk-client-mock";
import { beforeEach, describe, expect, it } from "vitest";
import { collectSecurityHub } from "../../tools/evidence/collectors/security-hub.js";

const hub = mockClient(SecurityHubClient);

describe("collectSecurityHub", () => {
  beforeEach(() => hub.reset());

  it("collects enabled standards and active open findings", async () => {
    hub.on(GetEnabledStandardsCommand).resolves({
      StandardsSubscriptions: [
        {
          StandardsSubscriptionArn: "sub",
          StandardsArn: "arn:aws:securityhub:eu-central-1::standards/cis-aws-foundations-benchmark/v/3.0.0",
          StandardsInput: {},
          StandardsStatus: "READY",
        },
      ],
    });
    hub
      .on(GetFindingsCommand)
      .resolvesOnce({ Findings: [finding("f1", "HIGH")], NextToken: "p2" })
      .resolvesOnce({ Findings: [finding("f2", "LOW")] });

    const { findings, artifacts } = await collectSecurityHub(new SecurityHubClient({}));

    expect(findings.map((f) => [f.id, f.severity, f.control])).toEqual([
      ["f1", "HIGH", "S3.8"],
      ["f2", "LOW", "S3.8"],
    ]);
    const filters = hub.commandCalls(GetFindingsCommand)[0]?.args[0].input.Filters;
    expect(filters?.RecordState).toEqual([{ Value: "ACTIVE", Comparison: "EQUALS" }]);
    expect(filters?.WorkflowStatus?.map((f) => f.Value)).toEqual(["NEW", "NOTIFIED"]);
    expect(artifacts.map((a) => a.name)).toEqual(["securityhub-standards.json", "securityhub-open-findings.json"]);
  });
});

function finding(id: string, label: SeverityLabel): AwsSecurityFinding {
  return {
    SchemaVersion: "2018-10-08",
    Id: id,
    ProductArn: "arn",
    GeneratorId: "gen",
    AwsAccountId: "111111111111",
    CreatedAt: "2026-12-01T00:00:00Z",
    UpdatedAt: "2026-12-02T00:00:00Z",
    Title: "S3 general purpose buckets should block public access",
    Description: "",
    ProductName: "Security Hub",
    Severity: { Label: label },
    Compliance: { SecurityControlId: "S3.8", Status: "FAILED" },
    Workflow: { Status: "NEW" },
    Resources: [{ Type: "AwsS3Bucket", Id: "arn:aws:s3:::logs" }],
  };
}

import {
  InvalidAccessException,
  paginateGetEnabledStandards,
  paginateGetFindings,
  type SecurityHubClient,
  StringFilterComparison,
} from "@aws-sdk/client-securityhub";
import { type Artifact, json } from "../bundle.js";

export interface OpenFinding {
  readonly id: string;
  readonly title: string;
  readonly severity: string;
  readonly product: string;
  readonly control?: string;
  readonly workflow: string;
  readonly resources: readonly { type: string; id: string }[];
  readonly firstObservedAt?: string;
  readonly updatedAt?: string;
}

const eq = (Value: string) => ({ Value, Comparison: StringFilterComparison.EQUALS });

export async function collectSecurityHub(
  client: SecurityHubClient,
): Promise<{ findings: OpenFinding[] | null; artifacts: Artifact[] }> {
  const standards = [];
  try {
    for await (const page of paginateGetEnabledStandards({ client }, {})) {
      for (const s of page.StandardsSubscriptions ?? []) {
        standards.push({ arn: s.StandardsArn, status: s.StandardsStatus });
      }
    }
  } catch (err) {
    if (!(err instanceof InvalidAccessException)) throw err;
    return {
      findings: null,
      artifacts: [json("securityhub-standards.json", { enabled: false, standards })],
    };
  }

  const findings: OpenFinding[] = [];
  const filters = {
    RecordState: [eq("ACTIVE")],
    WorkflowStatus: [eq("NEW"), eq("NOTIFIED")],
  };
  for await (const page of paginateGetFindings({ client, pageSize: 100 }, { Filters: filters })) {
    for (const f of page.Findings ?? []) {
      findings.push({
        id: f.Id ?? "",
        title: f.Title ?? "",
        severity: f.Severity?.Label ?? "INFORMATIONAL",
        product: f.ProductName ?? "",
        ...(f.Compliance?.SecurityControlId && { control: f.Compliance.SecurityControlId }),
        workflow: f.Workflow?.Status ?? "",
        resources: (f.Resources ?? []).map((r) => ({ type: r.Type ?? "", id: r.Id ?? "" })),
        ...(f.FirstObservedAt && { firstObservedAt: f.FirstObservedAt }),
        ...(f.UpdatedAt && { updatedAt: f.UpdatedAt }),
      });
    }
  }

  return {
    findings,
    artifacts: [
      json("securityhub-standards.json", { enabled: true, standards }),
      json("securityhub-open-findings.json", findings),
    ],
  };
}

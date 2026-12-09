import {
  ComplianceType,
  type ConfigServiceClient,
  paginateDescribeComplianceByConfigRule,
  paginateGetComplianceDetailsByConfigRule,
} from "@aws-sdk/client-config-service";
import { type Artifact, json } from "../bundle.js";

export interface RuleCompliance {
  readonly rule: string;
  readonly compliance: string;
  readonly nonCompliant: readonly { type: string; id: string; annotation?: string; recordedAt?: string }[];
}

export async function collectConfigCompliance(
  client: ConfigServiceClient,
  prefix: string,
): Promise<{ rules: RuleCompliance[]; artifacts: Artifact[] }> {
  const rules: RuleCompliance[] = [];

  for await (const page of paginateDescribeComplianceByConfigRule({ client }, {})) {
    for (const item of page.ComplianceByConfigRules ?? []) {
      const rule = item.ConfigRuleName;
      if (!rule?.startsWith(prefix)) continue;
      const compliance = item.Compliance?.ComplianceType ?? ComplianceType.Insufficient_Data;
      const nonCompliant = compliance === ComplianceType.Non_Compliant ? await nonCompliantResources(client, rule) : [];
      rules.push({ rule, compliance, nonCompliant });
    }
  }

  rules.sort((a, b) => a.rule.localeCompare(b.rule));
  return { rules, artifacts: [json("config-compliance.json", rules)] };
}

async function nonCompliantResources(client: ConfigServiceClient, rule: string) {
  const resources = [];
  const pages = paginateGetComplianceDetailsByConfigRule(
    { client },
    { ConfigRuleName: rule, ComplianceTypes: [ComplianceType.Non_Compliant] },
  );
  for await (const page of pages) {
    for (const result of page.EvaluationResults ?? []) {
      const qualifier = result.EvaluationResultIdentifier?.EvaluationResultQualifier;
      resources.push({
        type: qualifier?.ResourceType ?? "unknown",
        id: qualifier?.ResourceId ?? "unknown",
        ...(result.Annotation && { annotation: result.Annotation }),
        ...(result.ResultRecordedTime && { recordedAt: result.ResultRecordedTime.toISOString() }),
      });
    }
  }
  return resources;
}

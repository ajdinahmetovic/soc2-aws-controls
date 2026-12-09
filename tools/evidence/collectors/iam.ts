import {
  GenerateCredentialReportCommand,
  GetAccountPasswordPolicyCommand,
  GetAccountSummaryCommand,
  GetCredentialReportCommand,
  type IAMClient,
  NoSuchEntityException,
  ReportStateType,
} from "@aws-sdk/client-iam";
import { setTimeout } from "node:timers/promises";
import { type Artifact, json } from "../bundle.js";

export interface IamOptions {
  readonly pollIntervalMs?: number;
  readonly maxAttempts?: number;
}

export async function collectIam(client: IAMClient, options: IamOptions = {}): Promise<{ artifacts: Artifact[] }> {
  const report = await credentialReport(client, options.pollIntervalMs ?? 2000, options.maxAttempts ?? 30);

  let passwordPolicy = null;
  try {
    passwordPolicy = (await client.send(new GetAccountPasswordPolicyCommand({}))).PasswordPolicy ?? null;
  } catch (err) {
    if (!(err instanceof NoSuchEntityException)) throw err;
  }

  const { SummaryMap } = await client.send(new GetAccountSummaryCommand({}));

  return {
    artifacts: [
      { name: "iam-credential-report.csv", body: report },
      json("iam-password-policy.json", passwordPolicy),
      json("iam-account-summary.json", SummaryMap ?? {}),
    ],
  };
}

async function credentialReport(client: IAMClient, intervalMs: number, maxAttempts: number): Promise<string> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const { State } = await client.send(new GenerateCredentialReportCommand({}));
    if (State === ReportStateType.COMPLETE) {
      const { Content } = await client.send(new GetCredentialReportCommand({}));
      return new TextDecoder().decode(Content);
    }
    await setTimeout(intervalMs);
  }
  throw new Error(`Credential report not ready after ${maxAttempts} attempts`);
}

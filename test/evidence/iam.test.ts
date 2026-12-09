import {
  GenerateCredentialReportCommand,
  GetAccountPasswordPolicyCommand,
  GetAccountSummaryCommand,
  GetCredentialReportCommand,
  IAMClient,
  NoSuchEntityException,
} from "@aws-sdk/client-iam";
import { mockClient } from "aws-sdk-client-mock";
import { beforeEach, describe, expect, it } from "vitest";
import { collectIam } from "../../tools/evidence/collectors/iam.js";

const iam = mockClient(IAMClient);
const csv = "user,arn,mfa_active\n<root_account>,arn:aws:iam::111111111111:root,true\n";

describe("collectIam", () => {
  beforeEach(() => {
    iam.reset();
    iam.on(GetCredentialReportCommand).resolves({ Content: new TextEncoder().encode(csv) });
    iam.on(GetAccountSummaryCommand).resolves({ SummaryMap: { Users: 1, AccountMFAEnabled: 1 } });
  });

  it("polls until the credential report is complete", async () => {
    iam.on(GenerateCredentialReportCommand).resolvesOnce({ State: "STARTED" }).resolvesOnce({ State: "COMPLETE" });
    iam.on(GetAccountPasswordPolicyCommand).resolves({ PasswordPolicy: { MinimumPasswordLength: 14 } });

    const { artifacts } = await collectIam(new IAMClient({}), { pollIntervalMs: 0 });

    expect(iam.commandCalls(GenerateCredentialReportCommand)).toHaveLength(2);
    expect(artifacts.find((a) => a.name === "iam-credential-report.csv")?.body).toBe(csv);
    expect(JSON.parse(artifacts.find((a) => a.name === "iam-password-policy.json")!.body)).toEqual({
      MinimumPasswordLength: 14,
    });
  });

  it("records a missing password policy as null", async () => {
    iam.on(GenerateCredentialReportCommand).resolves({ State: "COMPLETE" });
    iam.on(GetAccountPasswordPolicyCommand).rejects(new NoSuchEntityException({ message: "none", $metadata: {} }));

    const { artifacts } = await collectIam(new IAMClient({}), { pollIntervalMs: 0 });

    expect(artifacts.find((a) => a.name === "iam-password-policy.json")?.body.trim()).toBe("null");
  });

  it("fails when the report never completes", async () => {
    iam.on(GenerateCredentialReportCommand).resolves({ State: "INPROGRESS" });
    await expect(collectIam(new IAMClient({}), { pollIntervalMs: 0, maxAttempts: 3 })).rejects.toThrow(/3 attempts/);
  });
});

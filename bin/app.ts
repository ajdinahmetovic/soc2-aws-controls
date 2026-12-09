import { App, Validations } from "aws-cdk-lib";
import { AwsSolutionsChecks } from "cdk-nag";
import type { Severity } from "../lib/constructs/finding-alerts.js";
import { Soc2ControlsStack } from "../lib/soc2-controls-stack.js";

const app = new App();
const ctx = (key: string): string | undefined => app.node.tryGetContext(key);

const slackWorkspaceId = ctx("slackWorkspaceId");
const slackChannelId = ctx("slackChannelId");

new Soc2ControlsStack(app, "Soc2Controls", {
  alerts: {
    minimumSeverity: (ctx("minimumSeverity") as Severity | undefined) ?? "HIGH",
    emails: ctx("alertEmails")?.split(",").filter(Boolean) ?? [],
    ...(slackWorkspaceId && slackChannelId && { slack: { workspaceId: slackWorkspaceId, channelId: slackChannelId } }),
  },
});

Validations.of(app).addPlugins(new AwsSolutionsChecks(app, { verbose: true }));

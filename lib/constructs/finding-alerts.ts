import { Duration, Stack } from "aws-cdk-lib";
import * as chatbot from "aws-cdk-lib/aws-chatbot";
import * as events from "aws-cdk-lib/aws-events";
import * as targets from "aws-cdk-lib/aws-events-targets";
import * as iam from "aws-cdk-lib/aws-iam";
import * as kms from "aws-cdk-lib/aws-kms";
import * as sns from "aws-cdk-lib/aws-sns";
import * as subscriptions from "aws-cdk-lib/aws-sns-subscriptions";
import { Construct } from "constructs";

const severities = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;
export type Severity = (typeof severities)[number];

export interface FindingAlertsProps {
  /** Lowest Security Hub severity that alerts. Default: HIGH. */
  readonly minimumSeverity?: Severity;
  /** Config rule name prefix that alerts on NON_COMPLIANT. Default: soc2-. */
  readonly configRulePrefix?: string;
  readonly emails?: readonly string[];
  /** Workspace must be authorized in the AWS Chatbot console first. */
  readonly slack?: { readonly workspaceId: string; readonly channelId: string };
}

/**
 * Routes new Security Hub findings and Config non-compliance to an encrypted SNS topic.
 * GuardDuty and Config findings reach Security Hub through its native integrations.
 */
export class FindingAlerts extends Construct {
  readonly topic: sns.Topic;
  readonly key: kms.Key;

  constructor(scope: Construct, id: string, props: FindingAlertsProps = {}) {
    super(scope, id);

    this.key = new kms.Key(this, "Key", {
      description: "Finding alerts topic",
      enableKeyRotation: true,
      pendingWindow: Duration.days(30),
    });

    this.topic = new sns.Topic(this, "Topic", {
      masterKey: this.key,
      enforceSSL: true,
    });

    const minimum = severities.indexOf(props.minimumSeverity ?? "HIGH");
    if (minimum < 0) {
      throw new Error(`minimumSeverity must be one of ${severities.join(", ")}`);
    }
    new events.Rule(this, "SecurityHubFindings", {
      description: "New active Security Hub findings at or above the minimum severity",
      eventPattern: {
        source: ["aws.securityhub"],
        detailType: ["Security Hub Findings - Imported"],
        detail: {
          findings: {
            Severity: { Label: severities.slice(minimum) },
            Workflow: { Status: ["NEW"] },
            RecordState: ["ACTIVE"],
          },
        },
      },
      targets: [new targets.SnsTopic(this.topic)],
    });

    new events.Rule(this, "ConfigNonCompliant", {
      description: "Control rules changing to NON_COMPLIANT",
      eventPattern: {
        source: ["aws.config"],
        detailType: ["Config Rules Compliance Change"],
        detail: {
          configRuleName: events.Match.prefix(props.configRulePrefix ?? "soc2-"),
          newEvaluationResult: { complianceType: ["NON_COMPLIANT"] },
        },
      },
      targets: [new targets.SnsTopic(this.topic)],
    });

    for (const email of props.emails ?? []) {
      this.topic.addSubscription(new subscriptions.EmailSubscription(email));
    }

    if (props.slack) {
      new chatbot.SlackChannelConfiguration(this, "Slack", {
        slackChannelConfigurationName: `${Stack.of(this).stackName}-alerts`,
        slackWorkspaceId: props.slack.workspaceId,
        slackChannelId: props.slack.channelId,
        notificationTopics: [this.topic],
        guardrailPolicies: [iam.ManagedPolicy.fromAwsManagedPolicyName("AWSDenyAll")],
        loggingLevel: chatbot.LoggingLevel.ERROR,
      });
    }
  }
}

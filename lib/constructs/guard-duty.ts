import * as guardduty from "aws-cdk-lib/aws-guardduty";
import { Construct } from "constructs";

export const guardDutyFeatures = [
  "S3_DATA_EVENTS",
  "EKS_AUDIT_LOGS",
  "EBS_MALWARE_PROTECTION",
  "RDS_LOGIN_EVENTS",
  "LAMBDA_NETWORK_LOGS",
  "RUNTIME_MONITORING",
] as const;

export type GuardDutyFeature = (typeof guardDutyFeatures)[number];

/** Security Hub controls that fail while a protection plan is disabled. */
export const guardDutyFeatureControls: Record<GuardDutyFeature, readonly string[]> = {
  S3_DATA_EVENTS: ["GuardDuty.10"],
  EKS_AUDIT_LOGS: ["GuardDuty.5"],
  EBS_MALWARE_PROTECTION: ["GuardDuty.8"],
  RDS_LOGIN_EVENTS: ["GuardDuty.9"],
  LAMBDA_NETWORK_LOGS: ["GuardDuty.6"],
  RUNTIME_MONITORING: ["GuardDuty.7", "GuardDuty.11", "GuardDuty.12", "GuardDuty.13"],
};

export interface GuardDutyProps {
  /** Protection plans to enable. Others are explicitly disabled. Default: S3_DATA_EVENTS. */
  readonly features?: readonly GuardDutyFeature[];
}

/** GuardDuty detector. Fails if a detector already exists in the region. */
export class GuardDuty extends Construct {
  readonly detector: guardduty.CfnDetector;
  readonly disabledFeatures: readonly GuardDutyFeature[];

  constructor(scope: Construct, id: string, props: GuardDutyProps = {}) {
    super(scope, id);

    const enabled = new Set<GuardDutyFeature>(props.features ?? ["S3_DATA_EVENTS"]);
    this.disabledFeatures = guardDutyFeatures.filter((f) => !enabled.has(f));

    this.detector = new guardduty.CfnDetector(this, "Detector", {
      enable: true,
      findingPublishingFrequency: "FIFTEEN_MINUTES",
      features: guardDutyFeatures.map((name) => ({
        name,
        status: enabled.has(name) ? "ENABLED" : "DISABLED",
      })),
    });
  }
}

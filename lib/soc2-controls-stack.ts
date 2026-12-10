import { Stack, type StackProps } from "aws-cdk-lib";
import * as accessanalyzer from "aws-cdk-lib/aws-accessanalyzer";
import type { Construct } from "constructs";
import { ConfigRecorder, type ConfigRecorderProps } from "./constructs/config-recorder.js";
import { ControlRules } from "./constructs/control-rules.js";
import { FindingAlerts, type FindingAlertsProps } from "./constructs/finding-alerts.js";
import { GuardDuty, type GuardDutyProps, guardDutyFeatureControls } from "./constructs/guard-duty.js";
import { SecurityHub, type SecurityHubProps } from "./constructs/security-hub.js";
import { controls } from "./controls.js";

export interface Soc2ControlsStackProps extends StackProps {
  readonly recorder?: ConfigRecorderProps;
  readonly securityHub?: SecurityHubProps;
  readonly guardDuty?: GuardDutyProps;
  readonly alerts?: FindingAlertsProps;
  /** Account-level IAM Access Analyzer. Default: true. */
  readonly accessAnalyzer?: boolean;
}

const inspectorControls = ["Inspector.1", "Inspector.2", "Inspector.3", "Inspector.4"];

export class Soc2ControlsStack extends Stack {
  readonly configRecorder: ConfigRecorder;
  readonly controlRules: ControlRules;
  readonly securityHub: SecurityHub;
  readonly guardDuty: GuardDuty;
  readonly alerts: FindingAlerts;

  constructor(scope: Construct, id: string, props: Soc2ControlsStackProps = {}) {
    super(scope, id, props);

    this.configRecorder = new ConfigRecorder(this, "Config", props.recorder);
    this.controlRules = new ControlRules(this, "Rules", {
      controls,
      recorder: this.configRecorder.recorder,
    });
    this.guardDuty = new GuardDuty(this, "GuardDuty", props.guardDuty);

    const disabledControls: Record<string, string> = {};
    for (const feature of this.guardDuty.disabledFeatures) {
      for (const control of guardDutyFeatureControls[feature]) {
        disabledControls[control] = `GuardDuty ${feature} disabled by configuration`;
      }
    }
    for (const control of inspectorControls) disabledControls[control] = "Amazon Inspector not deployed";

    this.securityHub = new SecurityHub(this, "SecurityHub", {
      ...props.securityHub,
      disabledControls: { ...disabledControls, ...props.securityHub?.disabledControls },
    });
    this.securityHub.node.addDependency(this.configRecorder);

    if (props.accessAnalyzer ?? true) {
      new accessanalyzer.CfnAnalyzer(this, "AccessAnalyzer", { type: "ACCOUNT" });
    }
    this.alerts = new FindingAlerts(this, "Alerts", props.alerts);
  }
}

import { Stack, type StackProps } from "aws-cdk-lib";
import type { Construct } from "constructs";
import { ConfigRecorder, type ConfigRecorderProps } from "./constructs/config-recorder.js";
import { ControlRules } from "./constructs/control-rules.js";
import { GuardDuty, type GuardDutyProps } from "./constructs/guard-duty.js";
import { SecurityHub, type SecurityHubProps } from "./constructs/security-hub.js";
import { controls } from "./controls.js";

export interface Soc2ControlsStackProps extends StackProps {
  readonly recorder?: ConfigRecorderProps;
  readonly securityHub?: SecurityHubProps;
  readonly guardDuty?: GuardDutyProps;
}

export class Soc2ControlsStack extends Stack {
  readonly configRecorder: ConfigRecorder;
  readonly controlRules: ControlRules;
  readonly securityHub: SecurityHub;
  readonly guardDuty: GuardDuty;

  constructor(scope: Construct, id: string, props: Soc2ControlsStackProps = {}) {
    super(scope, id, props);

    this.configRecorder = new ConfigRecorder(this, "Config", props.recorder);
    this.controlRules = new ControlRules(this, "Rules", {
      controls,
      recorder: this.configRecorder.recorder,
    });
    this.securityHub = new SecurityHub(this, "SecurityHub", props.securityHub);
    this.guardDuty = new GuardDuty(this, "GuardDuty", props.guardDuty);
  }
}

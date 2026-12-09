import { Stack, type StackProps } from "aws-cdk-lib";
import type { Construct } from "constructs";
import { ConfigRecorder, type ConfigRecorderProps } from "./constructs/config-recorder.js";
import { ControlRules } from "./constructs/control-rules.js";
import { controls } from "./controls.js";

export interface Soc2ControlsStackProps extends StackProps {
  readonly recorder?: ConfigRecorderProps;
}

export class Soc2ControlsStack extends Stack {
  readonly configRecorder: ConfigRecorder;
  readonly controlRules: ControlRules;

  constructor(scope: Construct, id: string, props: Soc2ControlsStackProps = {}) {
    super(scope, id, props);

    this.configRecorder = new ConfigRecorder(this, "Config", props.recorder);
    this.controlRules = new ControlRules(this, "Rules", {
      controls,
      recorder: this.configRecorder.recorder,
    });
  }
}

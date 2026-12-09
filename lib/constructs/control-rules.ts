import * as config from "aws-cdk-lib/aws-config";
import { Construct, type IDependable } from "constructs";
import type { Control } from "../controls.js";

export interface ControlRulesProps {
  readonly controls: readonly Control[];
  /** Rules are created after the recorder. */
  readonly recorder: IDependable;
}

export class ControlRules extends Construct {
  readonly rules: readonly config.ManagedRule[];

  constructor(scope: Construct, id: string, props: ControlRulesProps) {
    super(scope, id);

    this.rules = props.controls.map((control) => {
      const rule = new config.ManagedRule(this, control.id, {
        configRuleName: `soc2-${control.id}`,
        identifier: control.identifier,
        description: `[${control.criteria.join(", ")}] ${control.description}`,
        inputParameters: control.inputParameters,
      });
      rule.node.addDependency(props.recorder);
      return rule;
    });
  }
}

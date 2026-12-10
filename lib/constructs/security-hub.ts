import { Stack } from "aws-cdk-lib";
import * as securityhub from "aws-cdk-lib/aws-securityhub";
import { Construct } from "constructs";

export const SecurityHubStandard = {
  FOUNDATIONAL_BEST_PRACTICES: "aws-foundational-security-best-practices/v/1.0.0",
  CIS_3_0: "cis-aws-foundations-benchmark/v/3.0.0",
} as const;

export type SecurityHubStandard = (typeof SecurityHubStandard)[keyof typeof SecurityHubStandard];

export interface SecurityHubProps {
  /** Default: FOUNDATIONAL_BEST_PRACTICES, CIS_3_0. */
  readonly standards?: readonly SecurityHubStandard[];
  /** Control ID to reason. Disabled in FSBP. */
  readonly disabledControls?: Readonly<Record<string, string>>;
}

/** Security Hub with consolidated control findings. Fails if Security Hub is already enabled in the region. */
export class SecurityHub extends Construct {
  readonly hub: securityhub.CfnHub;
  readonly standards: readonly securityhub.CfnStandard[];

  constructor(scope: Construct, id: string, props: SecurityHubProps = {}) {
    super(scope, id);

    const { partition, region, account } = Stack.of(this);

    this.hub = new securityhub.CfnHub(this, "Hub", {
      enableDefaultStandards: false,
      autoEnableControls: true,
      controlFindingGenerator: "SECURITY_CONTROL",
    });

    const standards = props.standards ?? [SecurityHubStandard.FOUNDATIONAL_BEST_PRACTICES, SecurityHubStandard.CIS_3_0];
    this.standards = standards.map((standard) => {
      const disabled =
        standard === SecurityHubStandard.FOUNDATIONAL_BEST_PRACTICES
          ? Object.entries(props.disabledControls ?? {}).map(([control, reason]) => ({
              standardsControlArn: `arn:${partition}:securityhub:${region}:${account}:control/${standard}/${control}`,
              reason,
            }))
          : [];
      const cfn = new securityhub.CfnStandard(this, standard.split("/")[0]!, {
        standardsArn: `arn:${partition}:securityhub:${region}::standards/${standard}`,
        ...(disabled.length > 0 && { disabledStandardsControls: disabled }),
      });
      cfn.addResourceDependency(this.hub);
      return cfn;
    });
  }
}

import { App, Validations } from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import { AwsSolutionsChecks } from "cdk-nag";
import { Soc2ControlsStack } from "../lib/soc2-controls-stack.js";

export function synth() {
  const app = new App();
  const stack = new Soc2ControlsStack(app, "Test");
  return { app, stack, template: Template.fromStack(stack) };
}

export function synthWithNag(app: App) {
  Validations.of(app).addPlugins(new AwsSolutionsChecks(app));
  return () => app.synth();
}

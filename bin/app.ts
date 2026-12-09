import { App, Validations } from "aws-cdk-lib";
import { AwsSolutionsChecks } from "cdk-nag";
import { Soc2ControlsStack } from "../lib/soc2-controls-stack.js";

const app = new App();

new Soc2ControlsStack(app, "Soc2Controls");

Validations.of(app).addPlugins(new AwsSolutionsChecks(app, { verbose: true }));

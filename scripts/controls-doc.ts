import { writeFileSync } from "node:fs";
import { renderControlsDoc } from "../lib/controls-doc.js";

writeFileSync(new URL("../docs/controls.md", import.meta.url), renderControlsDoc());

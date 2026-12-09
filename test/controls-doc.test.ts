import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderControlsDoc } from "../lib/controls-doc.js";

describe("docs/controls.md", () => {
  it("is up to date", () => {
    const doc = readFileSync(new URL("../docs/controls.md", import.meta.url), "utf8");
    expect(doc, "run npm run docs:controls").toBe(renderControlsDoc());
  });
});

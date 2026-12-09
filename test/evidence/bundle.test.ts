import { createHash } from "node:crypto";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { json, writeBundle } from "../../tools/evidence/bundle.js";

const metadata = {
  account: "111111111111",
  region: "eu-central-1",
  principal: "arn:aws:sts::111111111111:assumed-role/Auditor/session",
  collectedAt: "2026-12-09T12:00:00.000Z",
  tool: "soc2-aws-controls@0.0.0",
};

describe("writeBundle", () => {
  it("writes artifacts and a manifest with matching digests", async () => {
    const dir = await mkdtemp(join(tmpdir(), "evidence-"));
    const manifest = await writeBundle(dir, metadata, [json("b.json", { b: 1 }), { name: "a.csv", body: "x,y\n" }]);

    expect(manifest.files.map((f) => f.name)).toEqual(["a.csv", "b.json"]);
    for (const file of manifest.files) {
      const content = await readFile(join(dir, file.name));
      expect(file.sha256).toBe(createHash("sha256").update(content).digest("hex"));
      expect(file.bytes).toBe(content.length);
    }
    expect(JSON.parse(await readFile(join(dir, "manifest.json"), "utf8"))).toEqual(manifest);
  });
});

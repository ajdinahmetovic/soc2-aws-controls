import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

export interface Artifact {
  readonly name: string;
  readonly body: string;
}

export interface BundleMetadata {
  readonly account: string;
  readonly region: string;
  readonly principal: string;
  readonly collectedAt: string;
  readonly tool: string;
}

export interface Manifest extends BundleMetadata {
  readonly files: readonly { name: string; bytes: number; sha256: string }[];
}

export const json = (name: string, data: unknown): Artifact => ({
  name,
  body: `${JSON.stringify(data, null, 2)}\n`,
});

/** Writes artifacts and a manifest with SHA-256 digests. The manifest is written last. */
export async function writeBundle(dir: string, metadata: BundleMetadata, artifacts: readonly Artifact[]): Promise<Manifest> {
  await mkdir(dir, { recursive: true });

  const files = [];
  for (const artifact of [...artifacts].sort((a, b) => a.name.localeCompare(b.name))) {
    const bytes = Buffer.from(artifact.body, "utf8");
    await writeFile(join(dir, artifact.name), bytes);
    files.push({ name: artifact.name, bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") });
  }

  const manifest: Manifest = { ...metadata, files };
  await writeFile(join(dir, "manifest.json"), json("manifest.json", manifest).body);
  return manifest;
}

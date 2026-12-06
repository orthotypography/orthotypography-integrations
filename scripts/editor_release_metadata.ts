import { appendFile } from "node:fs/promises";
import { readPackage } from "./manifests.ts";
import { npmDistTag } from "./npm_dist_tag.ts";

export interface EditorReleaseMetadata {
  readonly version: string;
  readonly npmTag: string;
}

/** Validates an editor SDK release tag without coupling it to adapter versions. */
export function resolveEditorReleaseMetadata(
  tag: string,
  version: string,
): EditorReleaseMetadata {
  const expectedTag = `editor-sdk-v${version}`;
  if (tag !== expectedTag) {
    throw new Error(`Release tag ${tag} does not match ${expectedTag}.`);
  }
  return { version, npmTag: npmDistTag(version) };
}

if (import.meta.main) {
  const outputPath = process.env.GITHUB_OUTPUT;
  if (outputPath === undefined) {
    throw new Error("GITHUB_OUTPUT is not available.");
  }
  const metadata = resolveEditorReleaseMetadata(
    process.argv[2],
    readPackage("editor-sdk").version,
  );
  await appendFile(
    outputPath,
    `version=${metadata.version}\nnpm_tag=${metadata.npmTag}\n`,
  );
}

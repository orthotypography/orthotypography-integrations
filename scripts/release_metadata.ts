import { appendFile } from "node:fs/promises";
import { adapterLaneVersion } from "./manifests.ts";
import { npmDistTag } from "./npm_dist_tag.ts";

const version = adapterLaneVersion();
const tag = process.argv[2];
const expectedTag = `v${version}`;
if (tag !== expectedTag) {
  throw new Error(`Release tag ${tag} does not match ${expectedTag}.`);
}

const outputPath = process.env.GITHUB_OUTPUT;
if (outputPath === undefined) {
  throw new Error("GITHUB_OUTPUT is not available.");
}

await appendFile(
  outputPath,
  `version=${version}\nnpm_tag=${npmDistTag(version)}\n`,
);

import { appendFile } from "node:fs/promises";
import { adapterLaneVersion, readPackage } from "./manifests.ts";

/**
 * Core dependency of one release lane: a published npm version, or an
 * immutable development commit of the core repository that cannot be
 * published.
 */
export type CoreDependency =
  | { readonly kind: "published"; readonly version: string }
  | { readonly kind: "development"; readonly commit: string };

const developmentPattern =
  /^github:orthotypography\/orthotypography#([0-9a-f]{40})$/;

/** Classifies a core dependency range, rejecting any mutable reference. */
export function parseCoreDependency(range: string): CoreDependency {
  if (/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(range)) {
    return { kind: "published", version: range };
  }
  const commit = developmentPattern.exec(range)?.[1];
  if (commit !== undefined) return { kind: "development", commit };
  throw new Error(
    `Core must be pinned to an exact version or a full commit SHA: ${range}`,
  );
}

function coreRange(
  key: "rehype" | "satteri" | "astro" | "editor-sdk",
  field: "dependencies" | "devDependencies",
): string {
  const range = readPackage(key)[field]?.["@orthotypography/core"];
  if (range === undefined) {
    throw new Error(`packages/${key} does not declare @orthotypography/core`);
  }
  return range;
}

/**
 * Core dependencies of the adapter and editor SDK release lanes. The rehype
 * and Sätteri adapters, and the tests of the Astro integration, must pin the
 * same core.
 */
export function laneCoreDependencies(): {
  readonly adapters: CoreDependency;
  readonly editorSdk: CoreDependency;
} {
  const adapterRanges = [
    coreRange("rehype", "dependencies"),
    coreRange("satteri", "dependencies"),
    coreRange("astro", "devDependencies"),
  ];
  if (new Set(adapterRanges).size !== 1) {
    throw new Error(
      `The adapters pin different cores: ${adapterRanges.join(", ")}`,
    );
  }
  return {
    adapters: parseCoreDependency(adapterRanges[0]),
    editorSdk: parseCoreDependency(coreRange("editor-sdk", "dependencies")),
  };
}

if (import.meta.main) {
  adapterLaneVersion();
  readPackage("editor-sdk");
  const { adapters, editorSdk } = laneCoreDependencies();
  const describe = (dependency: CoreDependency): string =>
    dependency.kind === "published"
      ? `published core ${dependency.version}`
      : `development core commit ${dependency.commit}`;
  console.log(`Adapters: ${describe(adapters)}`);
  console.log(`Editor SDK: ${describe(editorSdk)}`);
  const outputPath = process.env.GITHUB_OUTPUT;
  if (outputPath !== undefined) {
    await appendFile(
      outputPath,
      `adapters=${adapters.kind}\neditor_sdk=${editorSdk.kind}\n`,
    );
  }
}

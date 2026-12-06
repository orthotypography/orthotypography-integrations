/**
 * The manifests of the workspace packages: `package.json`, which npm and the
 * workspace resolve, and `jsr.json`, which JSR publishes. Each package must
 * carry the same name, version, and license in both, and the three adapters
 * share one version, their release lane's.
 */
import { readFileSync } from "node:fs";

/** A workspace package directory under `packages/`. */
export type PackageKey = "rehype" | "satteri" | "astro" | "editor-sdk";

/** The adapters, released together under `v<version>` tags. */
export const ADAPTERS: readonly PackageKey[] = ["rehype", "satteri", "astro"];

/** The fields of `package.json` that the scripts read. */
export interface PackageJson {
  readonly name: string;
  readonly version: string;
  readonly license: string;
  readonly description: string;
  readonly keywords: readonly string[];
  readonly author: string;
  readonly homepage: string;
  readonly repository: Readonly<Record<string, string>>;
  readonly bugs: Readonly<Record<string, string>>;
  readonly dependencies?: Readonly<Record<string, string>>;
  readonly devDependencies?: Readonly<Record<string, string>>;
  readonly peerDependencies?: Readonly<Record<string, string>>;
}

const root = new URL("../", import.meta.url);

function readJson(path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(new URL(path, root), "utf8"));
}

/** Returns the error of each field on which two manifests disagree. */
export function compareManifests(
  npm: Readonly<Record<string, unknown>>,
  jsr: Readonly<Record<string, unknown>>,
): string[] {
  const errors: string[] = [];
  for (const field of ["name", "version", "license"] as const) {
    if (npm[field] !== jsr[field]) {
      errors.push(
        `package.json ${field} ${JSON.stringify(npm[field])} differs from ` +
          `jsr.json ${field} ${JSON.stringify(jsr[field])}`,
      );
    }
  }
  return errors;
}

/** Reads a package's `package.json`, checked against its `jsr.json`. */
export function readPackage(key: PackageKey): PackageJson {
  const npm = readJson(`packages/${key}/package.json`);
  const errors = compareManifests(npm, readJson(`packages/${key}/jsr.json`));
  if (errors.length > 0) {
    throw new Error(`packages/${key}: ${errors.join("; ")}`);
  }
  return npm as unknown as PackageJson;
}

/** Reads a package's `jsr.json` exports. */
export function readJsrExports(key: PackageKey): unknown {
  return readJson(`packages/${key}/jsr.json`).exports;
}

/**
 * The version of the adapter lane: the three adapters must share it, and
 * Astro must depend on the rehype and Sätteri adapters of that version.
 */
export function adapterLaneVersion(): string {
  const [rehype, satteri, astro] = ADAPTERS.map(readPackage);
  if (
    satteri.version !== rehype.version || astro.version !== rehype.version
  ) {
    throw new Error(
      `Adapter versions differ: rehype=${rehype.version}, ` +
        `satteri=${satteri.version}, astro=${astro.version}`,
    );
  }
  for (const adapter of ["rehype", "satteri"] as const) {
    const range = astro.dependencies?.[`@orthotypography/${adapter}`];
    if (range !== rehype.version) {
      throw new Error(
        `@orthotypography/astro must depend on @orthotypography/${adapter} ` +
          `${rehype.version}, not ${range}`,
      );
    }
  }
  return rehype.version;
}

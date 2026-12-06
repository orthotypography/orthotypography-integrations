/**
 * Builds the npm packages into `npm/<package>/`: each package compiled by
 * TypeScript (`packages/<package>/tsconfig.build.json`), its declarations,
 * the sources the declaration maps point to, its README and the license, and
 * a `package.json` derived from the workspace manifest.
 *
 * Run with `npm run npm:build`, or `npm run npm:build:<package>` for one.
 */
import { execFileSync } from "node:child_process";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type CoreDependency,
  laneCoreDependencies,
} from "./core_dependency.ts";
import {
  adapterLaneVersion,
  type PackageJson,
  type PackageKey,
  readPackage,
} from "./manifests.ts";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

interface PackageLayout {
  /** The entry point, relative to the compiled directories. */
  readonly entry: string;
  /** The directory TypeScript compiles from, relative to the package. */
  readonly rootDir: string;
}

const LAYOUTS: Readonly<Record<PackageKey, PackageLayout>> = {
  rehype: { entry: "mod", rootDir: "src" },
  satteri: { entry: "mod", rootDir: "src" },
  astro: { entry: "mod", rootDir: "src" },
  // The SDK's entry point is `mod.ts`, beside `src/`.
  "editor-sdk": { entry: "mod", rootDir: "." },
};

/** Reads the published core version of a lane; development pins cannot be packaged. */
function publishedCoreVersion(
  lane: string,
  dependency: CoreDependency,
): string {
  if (dependency.kind === "development") {
    throw new Error(
      `${lane} depend on development core commit ${dependency.commit}; ` +
        "pin a published core version before packaging",
    );
  }
  return dependency.version;
}

const packageNames = Object.keys(LAYOUTS) as PackageKey[];
const selected = process.argv[2] as PackageKey | undefined;
if (selected !== undefined && !packageNames.includes(selected)) {
  throw new Error(`Unknown npm package: ${selected}`);
}

const coreDependencies = laneCoreDependencies();
const laneVersion = adapterLaneVersion();

async function buildPackage(key: PackageKey): Promise<void> {
  const manifest = readPackage(key);
  const coreVersion = key === "editor-sdk"
    ? publishedCoreVersion("The editor SDK", coreDependencies.editorSdk)
    : publishedCoreVersion("The adapters", coreDependencies.adapters);
  if (
    manifest.dependencies?.["@orthotypography/core"] !== undefined &&
    manifest.dependencies["@orthotypography/core"] !== coreVersion
  ) {
    throw new Error(`Unexpected core dependency of ${manifest.name}`);
  }
  if (key !== "editor-sdk" && manifest.version !== laneVersion) {
    throw new Error(`Unexpected version of ${manifest.name}`);
  }

  const source = join(ROOT, "packages", key);
  const out = join(ROOT, "npm", key);
  const { entry, rootDir } = LAYOUTS[key];
  await rm(out, { recursive: true, force: true });

  execFileSync(process.execPath, [
    join(ROOT, "node_modules/typescript/bin/tsc"),
    "--project",
    join(source, "tsconfig.build.json"),
  ], { stdio: "inherit" });

  // The declaration maps lead editors to the TypeScript sources, copied
  // under `src/` as the packages built by dnt had them.
  const compiledFrom = join(source, rootDir);
  for (
    const file of await readdir(compiledFrom, { recursive: true })
  ) {
    if (typeof file !== "string" || !file.endsWith(".ts")) continue;
    if (/(^|\/)tests?\//.test(file) || file.includes("node_modules")) continue;
    await mkdir(dirname(join(out, "src", file)), { recursive: true });
    await cp(join(compiledFrom, file), join(out, "src", file));
  }

  for (const file of await readdir(join(out, "types"), { recursive: true })) {
    const path = join(out, "types", file);
    if (file.endsWith(".d.ts.map")) {
      const map = JSON.parse(await readFile(path, "utf8"));
      map.sources = map.sources.map((entrySource: string) => {
        const original = resolve(dirname(path), entrySource);
        const copy = join(out, "src", relative(compiledFrom, original));
        return relative(dirname(path), copy);
      });
      await writeFile(path, JSON.stringify(map));
      continue;
    }
    if (!file.endsWith(".d.ts")) continue;
    // TypeScript rewrites the `.ts` extensions of relative imports in the
    // JavaScript it emits, not in the declarations. The lengths are equal,
    // so the declaration maps stay exact.
    const text = await readFile(path, "utf8");
    await writeFile(
      path,
      text.replace(
        /((?:from|import)\s*\(?\s*)(["'])(\.\.?\/[^"']*)\.ts\2/g,
        "$1$2$3.js$2",
      ),
    );
  }

  await cp(join(ROOT, "LICENSE"), join(out, "LICENSE"));
  await cp(join(source, "README.md"), join(out, "README.md"));
  await writeFile(
    join(out, "package.json"),
    `${JSON.stringify(publishedManifest(manifest, entry), null, 2)}\n`,
  );
}

/** The `package.json` of a built package. */
function publishedManifest(
  manifest: PackageJson,
  entry: string,
): Record<string, unknown> {
  return {
    name: manifest.name,
    version: manifest.version,
    description: manifest.description,
    keywords: manifest.keywords,
    author: manifest.author,
    homepage: manifest.homepage,
    repository: manifest.repository,
    license: manifest.license,
    bugs: manifest.bugs,
    type: "module",
    module: `./esm/${entry}.js`,
    types: `./types/${entry}.d.ts`,
    // The same shape as the packages built by dnt: one `import` condition.
    exports: {
      ".": {
        import: {
          types: `./types/${entry}.d.ts`,
          default: `./esm/${entry}.js`,
        },
      },
    },
    // The packages are ECMAScript 2022 with no runtime API; this range is the
    // one they have always declared, not the Node.js versions the repository
    // is developed with.
    engines: { node: ">=18" },
    sideEffects: false,
    dependencies: manifest.dependencies,
    ...(manifest.peerDependencies === undefined
      ? {}
      : { peerDependencies: manifest.peerDependencies }),
  };
}

for (const key of packageNames) {
  if (selected === undefined || selected === key) await buildPackage(key);
}

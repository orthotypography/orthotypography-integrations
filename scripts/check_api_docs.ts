/**
 * Checks that the API documentation of each named package can be generated,
 * as `deno doc` did until the move to Node.js, and that no export refers to a
 * type that is not exported and every `{@link}` resolves.
 *
 * Run with `node scripts/check_api_docs.ts <package>...`, for instance
 * `node scripts/check_api_docs.ts rehype satteri astro`.
 */
import { Application, TSConfigReader } from "typedoc";

const ENTRY_POINTS: Readonly<Record<string, string>> = {
  rehype: "packages/rehype/src/mod.ts",
  satteri: "packages/satteri/src/mod.ts",
  astro: "packages/astro/src/mod.ts",
  "editor-sdk": "packages/editor-sdk/mod.ts",
};

const packages = process.argv.slice(2);
if (packages.length === 0) {
  throw new Error("Name the packages to check.");
}

let failed = false;
for (const name of packages) {
  const entryPoint = ENTRY_POINTS[name];
  if (entryPoint === undefined) throw new Error(`Unknown package: ${name}`);
  const app = await Application.bootstrapWithPlugins({
    entryPoints: [entryPoint],
    tsconfig: `packages/${name}/tsconfig.build.json`,
    logLevel: "Warn",
    validation: {
      notExported: true,
      invalidLink: true,
      rewrittenLink: true,
      notDocumented: false,
    },
  }, [new TSConfigReader()]);
  const project = await app.convert();
  if (project === undefined) {
    failed = true;
    continue;
  }
  app.validate(project);
  if (app.logger.hasErrors() || app.logger.hasWarnings()) {
    console.error(`The API documentation of ${name} has errors or warnings.`);
    failed = true;
  }
}
if (failed) process.exit(1);
console.log(`API documentation checked: ${packages.join(", ")}.`);

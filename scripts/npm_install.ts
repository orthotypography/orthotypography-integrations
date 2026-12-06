/**
 * Installs the dependencies of the built npm packages into each of them, as
 * a consumer would get them, so that the smoke tests import each package
 * with its declared dependencies rather than the workspace's: the published
 * core for the rehype and Sätteri adapters and the editor SDK, and the
 * freshly built adapters for the Astro integration.
 *
 * Run with `npm run npm:install` after `npm run npm:build`.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const flags = ["install", "--no-save", "--no-package-lock", "--no-audit"];

function install(directory: string, extra: readonly string[] = []): void {
  const cwd = join(ROOT, "npm", directory);
  if (!existsSync(join(cwd, "package.json"))) return;
  execFileSync(npm, [...flags, ...extra], { cwd, stdio: "inherit" });
}

for (const directory of ["rehype", "satteri", "editor-sdk"]) {
  install(directory);
}
// The Astro integration depends on the adapters of its own version, which
// are not published yet when a release is checked.
install("astro", ["../rehype", "../satteri"]);

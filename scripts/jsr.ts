/**
 * Runs the `jsr` command-line tool with the Deno binary of the `deno`
 * development dependency. `jsr publish` delegates to `deno publish`; left to
 * itself, `jsr` 0.14.3 downloads Deno 2.6.7, whose check for slow types is
 * stricter than the Deno 2.9 releases the packages were published with. The
 * binary is pinned in `package-lock.json` like every other tool.
 *
 * Run with `node scripts/jsr.ts publish [--dry-run]`, in the directory of the
 * package's `jsr.json`.
 */
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const { runInstall } = require("deno/install_api.cjs") as {
  runInstall(): string;
};

const result = spawnSync(
  process.execPath,
  // The package exports its library, beside the command in `dist/`.
  [join(dirname(require.resolve("jsr")), "bin.js"), ...process.argv.slice(2)],
  {
    stdio: "inherit",
    env: { ...process.env, DENO_BIN_PATH: runInstall() },
  },
);
if (result.error !== undefined) throw result.error;
process.exit(result.status ?? 1);

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createMemoryDocument,
  prepareDocumentPlan,
  validateDocumentPlan,
} from "../mod.ts";
import { readFileSync } from "node:fs";

test("the public entry point exposes supported APIs", () => {
  for (
    const value of [
      createMemoryDocument,
      prepareDocumentPlan,
      validateDocumentPlan,
    ]
  ) {
    assert.equal(typeof value, "function");
  }
});

function manifest(name: string): { exports?: unknown } {
  return JSON.parse(
    readFileSync(new URL(`../${name}`, import.meta.url), "utf8"),
  );
}

test("the package declares only the neutral entry point", () => {
  assert.deepEqual(manifest("jsr.json").exports, { ".": "./mod.ts" });
  assert.deepEqual(manifest("package.json").exports, { ".": "./mod.ts" });
});

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  laneCoreDependencies,
  parseCoreDependency,
} from "../../../scripts/core_dependency.ts";
import { adapterLaneVersion } from "../../../scripts/manifests.ts";

const commit = "71d23eacad1a3722f316e65e3821f7fecad437e7";

test("core dependency distinguishes published and development pins", () => {
  assert.deepEqual(
    parseCoreDependency("0.1.0-alpha.3"),
    { kind: "published", version: "0.1.0-alpha.3" },
  );
  assert.deepEqual(
    parseCoreDependency(`github:orthotypography/orthotypography#${commit}`),
    { kind: "development", commit },
  );
});

test("core dependency rejects mutable or inexact references", () => {
  for (
    const range of [
      "^0.1.0",
      "~0.1.0-alpha.3",
      "latest",
      "*",
      "jsr:@orthotypography/core@0.1.0-alpha.3",
      "npm:@orthotypography/core@0.1.0-alpha.3",
      "github:orthotypography/orthotypography",
      "github:orthotypography/orthotypography#main",
      `github:orthotypography/orthotypography#${commit.slice(0, 7)}`,
      `github:someone/orthotypography#${commit}`,
      "file:../orthotypography",
    ]
  ) {
    assert.throws(() => parseCoreDependency(range), Error, range);
  }
});

test("the workspace manifests agree on each lane", () => {
  assert.match(adapterLaneVersion(), /^\d+\.\d+\.\d+/);
  const { adapters, editorSdk } = laneCoreDependencies();
  assert.ok(["published", "development"].includes(adapters.kind));
  assert.ok(["published", "development"].includes(editorSdk.kind));
});

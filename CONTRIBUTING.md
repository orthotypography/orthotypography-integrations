# Contributing to Orthotypography integrations

Thank you for helping improve Orthotypography integrations.

## Where a change belongs

This repository adapts the published
[orthotypography engine](https://github.com/orthotypography/orthotypography) to
other tools. It contains four packages:

| Package                                               | Purpose                                         |
| ----------------------------------------------------- | ----------------------------------------------- |
| [`@orthotypography/rehype`](packages/rehype/)         | Unified and rehype plugin                       |
| [`@orthotypography/satteri`](packages/satteri/)       | native Sätteri HAST hooks                       |
| [`@orthotypography/astro`](packages/astro/)           | Astro integration for either Markdown processor |
| [`@orthotypography/editor-sdk`](packages/editor-sdk/) | neutral document editor contract                |

Typographic rules, the documentary catalogue, presets, diagnostics, and text
changes belong in the engine repository. Integrations never re-implement or
patch a rule; they preserve the host's document structure and translate the
engine's results to it. Propose rule changes in the engine repository.

For substantial changes, open an issue first so that the expected behavior,
affected packages, and compatibility requirements can be discussed before
implementation.

## Setting up

You need [Node.js](https://nodejs.org/) 24, or 22.18 at least, with npm; npm
11.10 or later honours the minimum release age set in `.npmrc`. Node.js runs
the TypeScript sources, tests, and scripts directly. It is not required to
consume the published packages, and source code must remain portable to the
supported JavaScript runtimes.

```sh
npm ci
```

The repository is an npm workspace:

- `package.json` declares the workspace, the development tools, and the
  scripts;
- `packages/<name>/package.json` declares each package's name, version,
  exports, and dependencies, from which `scripts/build_npm.ts` derives the
  published `package.json`; `packages/<name>/jsr.json` repeats the name,
  version, and license for JSR, and the scripts refuse manifests that disagree;
- `scripts/` holds the npm build, smoke tests, and release scripts;
- `docs/` holds design notes and the roadmap, the only place where French is
  accepted;
- `npm/` receives the generated npm packages and is ignored by Git.

Dependencies are locked in `package-lock.json`. `.npmrc` refuses packages
published less than one day ago; a core version published more recently is
installed with `npm install --min-release-age=0`. The Markdown adapters and the
editor SDK pin their own core versions, in `packages/rehype/package.json` and
`packages/satteri/package.json` (repeated as a development dependency of
`packages/astro`) and in `packages/editor-sdk/package.json` respectively, either
to an exact published version or to an immutable development commit (see
below). Do not align them, or change either, outside a dedicated pull request.

Because Node.js strips types rather than compiling them, write only erasable
TypeScript syntax (no enums, namespaces, or constructor parameter properties)
and import relative modules with their `.ts` extension; TypeScript's
`erasableSyntaxOnly` option enforces this. Each package's sources are also
type-checked without Node.js types (`packages/<name>/tsconfig.build.json`).
Formatting is done by dprint with Deno's style, linting by oxlint with the
rules of `deno lint`'s recommended set, and the API documentation is checked by
TypeDoc.

## Scripts

Run scripts from the repository root.

| Script                             | What it does                                                                                                    |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `npm run check`                    | format check, lint, type check of the Markdown adapters, their tests, and the scripts, API documentation, and manifests |
| `npm test`                         | rehype, Sätteri, and Astro tests                                                                                |
| `npm run editor:check`             | the same checks for the editor SDK                                                                              |
| `npm run editor:test`              | editor SDK tests, which `npm test` does not run                                                                 |
| `npm run jsr:check`                | JSR publication dry run for the four packages; `jsr:check:adapters` and `jsr:check:editor-sdk` check one lane   |
| `npm run core:status`              | reports whether each lane depends on a published core or on a development commit                                |
| `npm run npm:check`                | builds every npm package into `npm/`, installs their dependencies, smoke-tests them, and runs pack dry runs     |
| `npm run npm:build:<package>`      | builds one npm package: `rehype`, `satteri`, `astro`, or `editor-sdk`                                           |
| `npm run format`                   | formats the code with dprint                                                                                    |

Choose the checks by the kind of change:

- Markdown or Astro adapters: `npm run check` and `npm test`.
- Editor SDK: `npm run editor:check` and `npm run editor:test`.
- Editor SDK packaging: `npm run npm:build:editor-sdk`, `npm run npm:install`,
  `node scripts/npm_editor_smoke.mjs`, and
  `node scripts/npm_editor_pack_check.mjs`.
- Dependencies, exports, manifests, or shared scripts: `npm run jsr:check`,
  `npm run npm:check`, and the test scripts of every affected package.
- Documentation only: check links and factual claims, and format the changed
  Markdown.

A lane pinned to a development core commit cannot pass the JSR and npm checks;
run its other checks and report the packaging checks as not applicable (see
[Trying an unreleased engine](#trying-an-unreleased-engine)).

A few practical notes:

- `npm run format` fixes what `npm run check:format` reports. The formatter
  configuration excludes Markdown, so check changed Markdown files explicitly.
- To run one test file, pass it to `node --test`, for example
  `node --test packages/astro/tests/integration_test.ts`.
- JSR dry runs and publications go through `scripts/jsr.ts`, which runs the
  `jsr` command-line tool with the Deno binary of the `deno` development
  dependency, since `jsr publish` delegates to `deno publish`.
- CI runs `check`, the tests under Node.js 22.18.0 and 24, the editor SDK
  checks, and, for each lane pinned to a published core, the JSR dry runs and
  npm package checks on every pull request.

## Trying an unreleased engine

To try an engine change locally, build the engine's npm package in a local
checkout of the core repository (`npm run npm:build`), then install it here
without saving it, run the tests, and restore the locked dependencies:

```sh
npm install --no-save ../orthotypography/npm
npm test
npm ci
```

Report such local runs separately from the checks against the pinned version.

A lane may adopt an unreleased engine line in a dedicated pull request by
pinning an immutable development dependency: a full commit SHA of the core
repository, written `github:orthotypography/orthotypography#<sha>`. Branch
names, tags, abbreviated SHAs, other repositories, and local paths are
rejected. Record the commit, the core pull requests it contains, and the planned
move to a published core in `docs/roadmap.md`. `npm run core:status` reports the
dependency of each lane, and `scripts/build_npm.ts` refuses to package a lane
pinned to a development commit. CI therefore skips the JSR dry runs and npm
package checks of that lane, and the lane cannot be released until it depends
on a published core again.

Since the move to Node.js, npm cannot yet install such a pin: the core
repository's `package.json` is private and builds its package only on request
(`npm run npm:build`), so a Git dependency on it provides no module. How a lane
consumes a development commit is an open decision recorded in
`docs/roadmap.md`.

## Tests

Cover positive cases, negative cases, protected content, and text split across
inline nodes, and check idempotence where applicable.

- The Markdown adapters must preserve the host's configured processor, logical
  text runs, inline node structure, and protected content such as `code`, `pre`,
  `script`, `style`, and raw HTML. Edits use the engine's source-coordinate text
  changes.
- The editor SDK keeps plans and batches immutable and complete, validates
  revisions and source context, and rejects unsupported native structures
  explicitly. It contains no editor-specific API.
- Fixtures must be sanitized. Never commit or log credentials, tokens, or
  private document content; credentials belong to the host application.
- Offline tests do not establish live editor compatibility. Report live
  validation separately and describe its exact scenario.

## Pull requests

Work on a dedicated branch based on the current `main` and keep each pull
request focused on one task. Describe the checks you ran and any known
limitation. Add user-facing changes to the `Unreleased` section of
[`CHANGELOG.md`](CHANGELOG.md). Package versions change only in release pull
requests; see [`RELEASING.md`](RELEASING.md).

Code, comments, API documentation, tests, commit messages, pull requests, and
the other repository files are written in English. French is accepted only in
`docs/`, and as linguistic data under test.

## License of contributions

By submitting a contribution to this repository, you agree that your
contribution is licensed under the MIT License that applies to this project.

You represent that you have the right to submit the contribution under those
terms. If you contribute on behalf of an employer or another organization, you
are responsible for ensuring that you have the necessary authorization.

See [LICENSE](LICENSE) for the complete license text.

# Agent instructions

This workspace owns the rehype, Sätteri, Astro, and document-editor SDK
packages. Core rules belong in
[orthotypography](https://github.com/orthotypography/orthotypography).

## Language

French is accepted only in `docs/`. Write all authored prose outside `docs/` in
English, including this file, every README, root-level documentation, code
comments, API documentation, and test descriptions. Use English for commit
messages and pull request descriptions. Preserve language-specific text under
test, source titles, and identifiers as data; this does not permit French
explanatory prose outside `docs/`. Track existing violations in the roadmap and
address them in scoped changes.

## Repository workflow

- Read `docs/roadmap.md` and the relevant source and tests before starting.
  Verify claims against the repository and releases; chat summaries can be
  stale.
- Git history has previously been rewritten. Before any edit, verify the current
  remote target branch SHA and base the work on that exact history. Preserve
  unrelated local changes; use a fresh checkout or worktree when needed.
- Recheck the remote head before pushing. If it moved, integrate the new state
  and review the result. Never force-push or restore an obsolete snapshot.
- Keep each task and commit focused. Use a dedicated branch and a reviewable PR
  for implementation unless the user explicitly authorizes a direct push.
- Record public API decisions and cross-repository dependencies in the issue or
  documentation. Coordinate changes to shared configuration and release scripts.
- Update the roadmap when a milestone changes. Distinguish planned, implemented,
  validated offline, validated live, and published; link supporting evidence.
- Complete implementation, appropriate validation, and documentation within the
  authorized scope. Report actual checks, failures, and remaining limitations. A
  green test run does not establish live editor compatibility or publication.
- Follow `RELEASING.md` for releases. Publishing packages requires authorization
  covering that release; a documentation push does not authorize publication.

## Runtime and design

Target the JavaScript ecosystem, including browsers and server runtimes.
Node.js (24, or 22.18 at least) is the canonical development environment, not a
required consumer runtime: package sources use no runtime API and are
type-checked without Node.js types. Node.js runs the TypeScript sources, tests,
and scripts directly, so write only erasable TypeScript syntax and import
relative modules with their `.ts` extension. Keep runtime-specific facilities
at explicit boundaries. Preserve deterministic,
source-backed rules, protected content, source coordinates, and atomic edits. Do
not introduce a model service into the normalization engine.

## Integration boundaries

- Preserve the host's configured Sätteri or Unified/Rehype processor, logical
  text runs, protected content, and inline node structure.
- Use source-coordinate `TextChange` sets for edits, not diagnostic replacement
  strings or whole-node preview replacement.
- Keep the editor SDK independent of editor providers. Native ranges, styles,
  transports, and provider identifiers belong in editor-specific adapters
  outside this package; do not add a provider entry point without a recorded
  decision.
- Validate full snapshot context and revision. Recheck the revision inside the
  native atomic transaction; preflight validation alone cannot prevent races.
- Preserve nominal, immutable plan/review objects and atomic batches. Partial
  acceptance covers whole proposal groups of the current plan, passed as its
  original group objects, never isolated changes; the batch of accepted groups
  stays atomic and is revalidated inside the native transaction. Do not support
  reconstruction, replay, or stale retries.
- Dismissed proposals belong to the client application, which keeps them and
  updates their ranges; the SDK only passes them to the core pass.
- Reject unsupported native structures and style operations explicitly. Keep
  live validation claims bounded by the recorded scenarios.
- Credential acquisition, refresh, and storage belong to the host application.
  Never commit or log credentials or unsanitized private document fixtures.

## Package and release boundaries

Astro adapters share the `v<version>` release lane. The editor SDK has its own
`editor-sdk-v<version>` lane. Do not synchronize their versions or core
dependencies implicitly. Consult current package manifests and release workflows
before changing either lane.

Each lane depends on an exact published core version, declared in the
`package.json` of its packages, or on an explicitly documented immutable
development dependency: a full core commit SHA, recorded in the roadmap with
the core pull requests it contains. Under Node.js, how such a commit is
installed is still an open decision (`docs/roadmap.md`). A lane on a development
dependency cannot be packaged or released; move it to the published core in a
dedicated pull request once publication is authorized.

## Validation

Install the development tools with `npm ci`; the scripts are defined in
`package.json`.

- Markdown/Astro changes: `npm run check` and `npm test`.
- SDK changes: `npm run editor:check` and `npm run editor:test`. The root test
  script does not run SDK tests.
- SDK packaging: `npm run npm:build:editor-sdk`, `npm run npm:install`,
  `node scripts/npm_editor_smoke.mjs`, and
  `node scripts/npm_editor_pack_check.mjs`.
- Shared packaging changes: `npm run jsr:check` and `npm run npm:check`, plus
  both affected test lanes.
- For documentation-only changes, inspect Markdown, links, and factual claims.
  The formatter configuration (`dprint.json`) does not include Markdown, so
  check changed Markdown explicitly. Report live checks separately from offline
  fixtures.

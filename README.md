# tr-plugin-decision

White-label Total Recall decision plugin: typed decisions (choice, yes/no, score) from a System One decision model with confidence gates, fallbacks and SSSS decision records; the layout engine for composing UI from SSSS documents.

Status: implementation in progress; question-set and record code exists, but Phase 2 acceptance is reopened for parser, hashing and SSSS operation-path corrections. See `docs/projects/` for the full audit, PRD, architecture, development plan and tracker.

## CLI Commands

```bash
npx total-recall decision status        # Show configuration and status
npx total-recall decision run            # Run a decision with --state, --questions, or --set
npx total-recall decision sets list      # List question sets in vault
npx total-recall decision sets show <id> # Show details of a question set
npx total-recall decision sets validate  # Validate question set documents
npx total-recall decision log            # View decision event log
npx total-recall decision test           # Live smoke test
```

All commands support `--json`. Exit codes: 0 ok, 1 usage, 2 not configured, 3 API failure, 4 abstained.

## Development

```bash
npm test              # Run all tests
node cli.mjs          # Direct CLI invocation
```

Install into a Total Recall brain: `total-recall plugin install <git url of this repo>`.

## Question Sets

Live in `vault/decisions/<set-id>.md` as SSSS frontmatter documents (type: `decision_questions`). They declare Jev-shaped questions (choice with options, noul yes/no, score), per-outcome confidence gates, a fallback string, and plugin/app owner. The body describes when to use the set.

## Readiness reconciliation — 2026-09-30

[Canonical correction plan](docs/projects/in-progress/DECISION_PLUGIN/DECISION_PLUGIN_PROJECT_TRACKER.md). No fresh suite was run against this external repository HEAD during the documentation review. Run `npm test` and configured gates on the Mac mini in a bounded background job. The Total Recall central preview is unwired static UI and is not an operational demonstration of this plugin.

- **PIC-044:** src/store.mjs:183 appends decisions.jsonl directly despite tracker claim that records use the host operation path.
- **PIC-045:** src/store.mjs:220 hashes state with a root-key JSON replacer, excluding nested keys absent from the root key list.
- **PIC-046:** src/store.mjs:141 parses one line per key and JSON values rather than general YAML, while the skill documents nested YAML question sets.
- **PIC-047:** Central DecisionPreview.tsx:120 displays fixed confidence values; no plugin-owned UI exists. Composer, Python client and eval CLI remain unchecked scope.

Durable capability state must use validated SSSS operations. Delivery requires a real clean-install command/UI walkthrough, explicit unavailable/error states and actual result provenance. Tests may use synthetic fixtures; shipped capability behavior may not.

## Use it two ways

This plugin is a reusable brick, so a new project does not start from zero.

**Add it to a project (for apps you build and ship).** From the project directory:

```sh
total-recall plugin vendor https://github.com/gregiteen/tr-plugin-decision.git 
```

This copies the plugin's source, skills, tests and docs into `bricks/decision` and records it in `tr-bricks.json`. Your project then owns that code: edit it, test it in your own gates, and ship it with no runtime dependency on this plugin or on Total Recall. Combine as many bricks as the project needs. List them with `total-recall plugin bricks`.

**Use it directly with Total Recall (for your own machines and workflow).** Install it with `total-recall plugin install https://github.com/gregiteen/tr-plugin-decision.git` and run `total-recall decision`. Manage its credentials with `total-recall auth secret` and its skills with `total-recall skill`.

Native-only state: new installations use validated SSSS records and the shared auth owner. Legacy imports and compatibility fallback formats are not supported.

# TR_PLUGIN_DECISION_MASTER — Audit

> **Project Prefix**: `TR_PLUGIN_DECISION_MASTER`
> **Kanban State**: 🏗️ In Progress
> **Author**: Codex
> **Date**: 2026-12-05
> **Audit Status**: Complete
> **Audited commit**: 7e48620c810d1f575b9033aab7292eb0ec3111d8 with the existing checkout changes described below

## 1. Scope and method

Read the five documents in each source project and audited their tracker checkboxes against the Decision CLI, all eight `src/` modules, owner tests and fixtures, native Home and chunks, package and plugin manifests, registry, configuration schema and examples, and the five `vault/` documents. The sources are preserved under [DECISION_PLUGIN](../../archived/DECISION_PLUGIN/ARCHIVED.md) and [DECISION_QUICKSTART](../../archived/DECISION_QUICKSTART/ARCHIVED.md). Installed host code was inspected through the dependency in this checkout. Earlier tracker receipts establish what their authors observed at those revisions. Current local tests establish owner behavior under fixtures. Live, installed, and external consumer acceptance remains scoped to its own evidence.

## 2. Inventory

The shipped entry points are `cli.mjs`, the Node client and connections modules, and `ui/home.js` with six SSSS chunks (`plugin.json:79–147,171–182,214–218`; `package.json:19–31`). The largest owner runtime modules examined were `src/client.mjs` (426 lines) and `cli.mjs` (384 lines). The root README is the user entry point. Generated OpenWiki is supporting context. The Quickstart example and screenshot are tracked documentation assets excluded from the npm package file list.

## 3. Runtime surface

`status`, `sets` and `log` are declared reads. `run`, `test` and `compose` are declared writes (`plugin.json:82–146`). `run` can call a provider and append a decision, `test` can call a provider, and `compose` can publish through the authenticated host (`cli.mjs:88–115,150–225,308–322`). No Decision-owned scheduler is declared. Configuration uses `TR_PLUGIN_CONFIG` for the Decision host record, `TR_PLUGIN_ID` to ignore a foreign plugin's configuration, `TR_PACKAGE_ROOT` for native host modules, and `TOTAL_RECALL_BIN` for CLI dispatch. Runtime overrides are `DECISION_MODEL`, `DECISION_PROVIDER`, `DECISION_TIMEOUT`, `DECISION_ENDPOINT`, and `DECISION_VAULT`. Evidence is in `src/config.mjs:13–43,57–119`, `auth-client.mjs:4–11`, `src/ssss-store.mjs:19–47`, and `cli.mjs:20–26`. `.env.example` is a generic scaffold of names and does not define Decision credential resolution.

## 4. Data and state

The Quickstart fixture and `vault/decisions/smoke-test.md:1–11` share the `decision_questions` parser, validator and typed definitions. The other vault documents are starter assistant, rule, task and workflow examples. The CLI reads question sets from the selected vault and appends provider or deterministic fallback events via `PluginStateStore` to `.events/decisions.jsonl` (`cli.mjs:29–60,81–84,174–217`; `src/store.mjs:117–189`). The adapter verifies the host package name and module, including the installed module export (`src/ssss-store.mjs:19–47`). The native append passes a fresh event ID as its idempotency key. That proves adapter use and per-write identity. Stable CLI retry identity, full event shape enforcement, live extension loading and installed restart/replay still need evidence.

## 5. Integrations

Decision owns typed requests and adapters for OpenRouter and OpenAI. The host owns persisted configuration and destination authorization. AI Models owns `decision/default` targets and credit incidents. Auth supplies the selected credential. Operator Alerts owns delivery downstream of AI Models. The shipped connection reporter consumes actual ledger rows and returns `connected`, `failed` or `unknown` without reading keys or calling a provider (`src/config.mjs:13–31,57–119,133–153`; `src/client.mjs:58–78,188–210,328–329,391–426`; `src/connections.mjs:18–58`; `test/connections.test.mjs:108–152`).

## 6. Security and privacy

Configured provider use resolves Auth references, confines the shared OpenRouter key to official endpoints, rejects redirects, and permits an HTTPS retry only on the same origin (`src/config.mjs:79–119`; `src/client.mjs:26–31,125–179,391–426`; `test/client.test.mjs:6–16`; `test/native-auth-failure.test.mjs:8–60`). Provider input can include private decision state. Current ledger rows store the hash and evaluations, and the Home limits rendered provenance (`src/store.mjs:165–189`; `test/ui-home-chunks.test.mjs:99–128`). The prospective raw-state opt-in, authorized dispatch and malformed event denial require acceptance. Test credentials and synthetic inputs are reserved for fixtures.

## 7. Standing-rule conflicts and sequencing

The September card plan is historical. The native Home replaced the retired card and drives the same CLI envelopes documented by Quickstart. The November dedicated-only credential and explicit-model description predates saved overrides, ordered AI Models profiles and provider-specific Auth resolution. The old `ask` and `probe` names correspond to current `run` and `test`; configuration writes go through the host. The old local composer design overlaps the shipped host-backed publication path. Its missing catalog, blueprint/export, persistence and fallback requirements carry forward through the host contract. Parser/outcome and event contracts come first, then installed proofs, dashboard and composer acceptance, and release closure. The approval boundary for live metered inference takes precedence over the old plan's “one live probe per phase” language.

## 8. Quality baseline

On the Mac mini, the first owner gate attempt encountered an active machine-wide lock (PID 59495). The check was retried after that process exited. With `TR_PACKAGE_ROOT` set to this checkout's installed host, `total-recall code-quality run --tier full --json` exited 0 in run `7601c22b-7159-40ce-8d57-ff3e7a605778`. All three configured checks passed, with zero findings. The Node suite passed 85/85 tests with zero skips, including the actual installed host receipt validator. Conformance passed 17/17 CLI smoke checks and 24/24 fixtures on each transport. The white-label scan from the push skill returned no matches. The baseline is the working checkout at the audited revision with pre-existing harness instruction edits and the host dependency pin changed from 3.52.20 to 3.52.22 in package and lockfile. It is a pre-change baseline, so candidate and clean-install proofs remain open.

The installed command `total-recall decision sets validate docs/projects/in-progress/DECISION_QUICKSTART/decision-example.md --json` exited 0 and returned `ok: true`. The fresh suite passed the UI test that previously lacked the local SSSS dependency. The archived screenshot is historical. It shows the pre-archive path and is kept with the example.

## 9. Debt and dead code

| Historical completion group | Current check and remaining gap |
| --- | --- |
| Discovery, scaffold and Quickstart (three checked tasks) | Both five-file sets exist. The source README, synthetic YAML and image are present. The installed offline validator and the conformance/bundle tests passed. The README is updated during the move to retain the workflow and links. |
| Node core, gates, settings and CLI | `src/decision.mjs:4–71` provides typed accessors. `src/client.mjs:21–31,80–185,391–426` implements timeouts, transport and response handling. `src/gates.mjs:5–35` applies question-key thresholds and `*`. `test/client.test.mjs:6–218` covers typed results, gate thresholds, errors, no input and endpoint fallback. The default timeout is now 30 seconds. The old per-call cost ceiling and blanket never-throws expectation are broader than the implementation. The explicit unsupported provider path throws at `src/client.mjs:95–98`. M-03 carries contract reconciliation and a timeout regression check. |
| Registry and ledger | `registry/extensions/decision.json` declares question, event, layout and eval types. `test/phase2.test.mjs:134–247` and `test/store.test.mjs:44–64` cover parser/value round trips and native append/read. A registry declaration does not prove installed registration or ownership enforcement. |
| Retired card, responsive inspection and packaging | `plugin.json:171–182`, `ui/home.js`, `DESIGN.md`, six chunks and `test/ui-home-chunks.test.mjs:31–128` support the current implementation and historical H-01–H-07. Historical card inspection, package verification and test counts stay with the original tracker. The current Home needs its own mounted real-host walkthrough. |
| Named pages and PW-30 | `cli.mjs:88–115` and `test/phase2.test.mjs:329–395` verify the Home/named request shapes and rejection of incomplete destinations using a fake host API. Historically PW-30 recorded a live named page and exact Creator revision readback; current preview and brain-only routing remain acceptance work. |
| Connections, D-B03 and defaults | `test/connections.test.mjs:25–152`, `test/auth-client.test.mjs:4–23`, `test/native-auth-failure.test.mjs:8–60` and `test/default-config.test.mjs:92–301` exercise real receipt validation under fixtures, Auth failure, profile/explicit callers, safe diagnostics and the ordered chain. Historical installed release, live endpoint equivalence and consumer receipts are scoped to their dates. |
| AIM-13 | Both handlers report credit failures at the shared boundary and preserve the selected Auth name and fallback (`src/client.mjs:139–143,188–210,409–425`; `src/config.mjs:133–153`; `test/client.test.mjs:279–298`; `test/default-config.test.mjs:195–207`). The Dec 4 live rejection and released install remain historical receipts. |

No owner implementation or declared command exists for the portable Python SDK, eval CLI, or discovery CLI. The developer-only probe and audit prompt are starting material. There is no shipped local `src/composer.mjs` or public `--from/--catalog/--target` contract. The installed host route uses authorized workspace candidates and publishes accepted selections, returning 422 without an eligible Decision selection (installed `src/server/routes/ui-chunks.mjs:171–210`). That is partial coverage of the original composer work.

## 10. Deploy and operations

Git installation tracks the default branch, so the owner [push skill](../../../../.agent/skills/push/SKILL.md) treats main updates as releases. Use the repository's reviewed landing path, Mac mini gates, white-label scan and clean manifest installation. A documentation-only change requires no version bump or tag, subject to the existing push hold. Future runtime release closure also checks package contents, installed identity, upgrade and rollback. The harness owns the documentation commit and landing under this assignment.

## 11. Content and product fit

New users can verify a synthetic typed question set offline before configuring a provider. For `run`, the README explains outbound data and ledger effects and distinguishes provider failure from abstention/fallback. The master tracks the validated CLI, portable client and installed UI as one feature with shared data and provenance contracts. A successful offline Quickstart remains a check of the parser and documentation.

## 12. Findings register

| ID | Priority | Current evidence and impact | Disposition |
| --- | --- | --- | --- |
| A-001 | P1 | Native state binding exists and manifest effects are declared. Event validation is presence-only and the entry point generates a fresh ID per write (`src/store.mjs:117–136`; `plugin.json:82–146`). | M-01 retains PIC-044 and D-B01 authorization, validation and replay acceptance. |
| A-002 | P1 | Strict shared parsing, rejection of null fields, finite thresholds and distinct choice options are implemented (`src/store.mjs:10–110`). The source PRD also describes structured criteria and validation on write. Set files currently require a criteria string, while inline run checks only basic question kinds (`cli.mjs:157–174`). | M-02 retains PIC-046 full acceptance, round trips and version parity. |
| A-003 | P1 | Provider, fallback and abstention are distinguished in CLI and Home. Partial provider results can leave unanswered items with defaults and `act: true` in CLI output, since gating iterates received answers (`cli.mjs:174–219`; `src/gates.mjs:10–34`; `src/decision.mjs:18–71`). | M-03 and M-13 retain outcome, privacy and hosted parity with evidence from remaining consumers. |
| A-004 | Resolved | The hash includes nested values recursively and preserves array order (`src/store.mjs:165–168`; `test/phase2.test.mjs:170–182`). | PIC-045 verified done as M-19. |
| A-005 | P2 | Ledger filtering stops at the oldest qualifying limit before the Home sorts the returned subset (`src/store.mjs:144–158`; `cli.mjs:289–304`; `ui/home.js:335`). | M-04 retains H-10. |
| A-006 | P1 | Node contract exists. Python and its reference-app adoption, eval scoring and discovery packaging are unimplemented. | M-05 through M-08 retain owner and external acceptance. |
| A-007 | P1 | Host-backed compose and saved-page forwarding are in source and covered by request fixtures. Catalog blueprint/export, deterministic fallback, brain-only acceptance and live latency remain open. | M-09, M-10, M-12 and M-15. Preserve named-page behavior and validated inputs. |
| A-008 | P1 | Release push and npm publication require operator authorization. Live metered probes require separate approval. Prior receipts are scoped to their approved runs. | M-14, M-15 and M-17 remain blocked by approval. |
| A-009 | P2 | The Quickstart and old plugin tracker paths appear in `README.md:14,17,19,67,86`. | M-18 covers file preservation, link repair and post-move offline validation. |

## 13. Disposition ledger and counts

The source count is the number of task checkboxes in each original tracker. At the audited revision DECISION_PLUGIN has 72 checkboxes and 26 open, compared with 68 and 25 in the assignment brief. The ledger covers every open checkbox in the checkout. Repeated checklists in the development plan express the same work. References below use the original tracker line numbers, preserved by moving the original files byte for byte.

| Tracker | Total | Closed at intake | Open at intake | Merged | Verified done | Obsolete |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| DECISION_PLUGIN | 72 | 46 | 26 | 25 | 1 | 0 |
| DECISION_QUICKSTART | 3 | 3 | 0 | 0 | 0 | 0 |
| Source total | 75 | 49 | 26 | 25 | 1 | 0 |

The master tracker contains **19 tasks**, **17 open** including blocked tasks, and **2 closed** (consolidation and recursive hashing). A source task maps to one master task in this ledger. Related acceptance requirements can be prerequisites within the master plan.

| DECISION_PLUGIN tracker line | Source task | Disposition |
| ---: | --- | --- |
| 35 | Full question-set parser and validation acceptance | Merged → M-02 Question-set contract and validation |
| 36 | Native event path and state hash corrections | Merged → M-01 Authorized native ledger |
| 41 | Generated dependency-free Python client | Merged → M-05 Portable Python client |
| 42 | Reference app test acceptance | Merged → M-06 Reference app adoption |
| 45 | Eval CLI with reference suite agreement | Merged → M-07 Decision evaluations |
| 46 | Find decision points from the audit | Merged → M-08 Decision discovery |
| 50 | Composer candidates, batching and catalog validation | Merged → M-09 Catalog composition and blueprint |
| 51 | Composer exports and blueprint record/event | Merged → M-09 Catalog composition and blueprint |
| 52 | Deterministic composition with no model | Merged → M-10 Deterministic composition fallback |
| 53 | Real page benchmark under one second | Merged → M-15 Live composition and benchmark |
| 70 | Await authorization for Git push and npm publication | Merged → M-17 Operator release authorization (blocked) |
| 95 | PIC-044 native ledger, authorization and replay | Merged → M-01 Authorized native ledger |
| 96 | PIC-045 recursive canonical hash | Verified done → M-19 Recursive state identity. `src/store.mjs:165–168` implements it. `test/phase2.test.mjs:170–182` passed for changed nested values, reordered object keys and array order. |
| 97 | PIC-046 parser, validation and version parity | Merged → M-02 Question-set contract and validation |
| 98 | PIC-047 real UI and remaining composition, client and eval proof | Merged → M-13 Installed Home and capability acceptance |
| 102 | Exact candidate Mac mini suite and gates | Merged → M-11 Candidate gates |
| 103 | Clean brain dispatch, registration, UI and persistence | Merged → M-12 Clean brain and registered destinations |
| 104 | Live UI actions, recovery and restart with authentic provenance | Merged → M-13 Installed Home and capability acceptance |
| 105 | Separate live probe and durable record evidence, fixture cleanup | Merged → M-14 Authorized live Decision evidence (blocked) |
| 106 | Manifest/package/docs, rollback and excludes | Merged → M-16 Packaging and release readiness |
| 112 | D-B01 ledger, hash, effects and authorization | Merged → M-01 Authorized native ledger |
| 113 | D-B02 validation, CLI outcomes, Home and remaining capability proofs | Merged → M-03 Typed outcome and safety contract |
| 123 | Real Jev composition from the preview with Auth | Merged → M-15 Live composition and benchmark (blocked) |
| 135 | H-09 rendered dashboard walkthrough | Merged → M-13 Installed Home and capability acceptance |
| 136 | H-10 oldest-first log follow-up | Merged → M-04 Recent decision log |
| 145 | Registered `compose --brain` | Merged → M-12 Clean brain and registered destinations |

### Impact on the requested change

The two archived trackers preserve the historical assignments and receipts. The master carries forward all unresolved scope and keeps live work behind its existing approvals. DECISION_QUICKSTART's three checked tasks are preserved in its archived tracker. Its old missing-module check is superseded by the full passing baseline. Its separate live authorization boundary remains in M-14 and M-15.

## 14. Decisions and external owners

Only the operator can release the push/npm hold and authorize new bounded metered probes. The dependency owners and required evidence are named in the master architecture and development plan. The archival records are a transfer of ownership. The source trackers retain their original checkboxes, dates, and receipts.

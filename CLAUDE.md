Read and follow .agent/skills/total-recall/SKILL.md on every turn.

# tr-plugin-decision — agent guide

This repo uses **SSSS** (Structured Semantic Syntax System) as its state contract.

## Source of truth
- `vault/` is the only source of truth — typed Markdown documents with YAML
  frontmatter. Every file declares a `type` defined in the `@gregiteen/ssss-cli` core registry.
- Mutate the vault through the standard, not by hand-writing files in bulk:
  `npx ssss` for bundle/tenant tooling, or the `@gregiteen/ssss-cli/engine` Operation Contract
  in code.

## Portability (§5.5) — the rule that matters
- `structural` documents (rules, workflows, pages, assistants) are the sellable model.
- `tenant_private` documents (tasks, customer data) are **never** shipped in a
  `template`/`sale` export.
- Run `npx ssss help portability` before adding a new document type.

## Verify before claiming done
- `npm test` replays the canonical Operation Contract fixtures through the engine
  and round-trips `vault/` as a `sale` bundle. Keep it green.

## Memory (Total Recall)
- Persistent rules/decisions live in `.agent/skills/total-recall` via the
  `npx total-recall remember` / `recall` CLI. Save corrections and decisions there.

<!-- BEGIN INJECTED ACTIVE DIRECTIVES: do not edit by hand; rebuilt by total-recall surface -->
# 🔴 MANDATORY FIRST STEP: TOTAL RECALL CLI & TASK ROUTING

1. RUN TOTAL RECALL CLI HELP FIRST:
`total-recall --help`
(or in a source checkout: `node bin/total-recall.mjs --help`)
Inspect all core capabilities, installed plugins, and commands.

2. RUN TOTAL RECALL CONTEXT BEFORE ACTING:
`total-recall context "task description" --action <actions>`
Read the complete returned capsule and require ready:true. Unknown rule applicability is conservatively required. If it exits 2, stop: the required set exceeds its budget; inspect overflow and explicitly raise the budget or curate applicability before action.

Total Recall is the agent's working memory, toolset, and single source of truth across all decisions. Refresh at every changed task, action or project, and after a memory/skill edit. Do not infer applicability from semantic similarity. CLI retrieval is local and works without the server. Skills have compact entrypoints; load only relevant references. Canonical vault writes use the validated CLI.

DO NOT SKIP THIS. Run Total Recall CLI help and context first before doing anything else.

---

### NEVER ask the user for a credential before searching EVERY Total Recall secrets store. [never-ask-for-a-secret-before-searching-all-tr-stores]

NEVER ask the user for a credential before searching EVERY Total Recall secrets store. The store is chosen by brain/cwd and DIFFERS per repo: global = ~/.agent/skills/total-recall/config/secrets.enc (list it with: TR_SECRETS_BRAIN=/Users/greg/.agent/skills/total-recall total-recall secret list), workspace = /Users/greg/Github/.agents/skills/total-recall/config/secrets.enc, and per-repo <repo>/.agent/skills/total-recall/config/secrets.enc. Known provider keys: VERCEL_API_TOKEN, VERCEL_TEAM_ID, SMTP2GO_API_KEY, DEVELOPER_SMTP2GO_API_KEY, MAILCOW_API_KEY, DEVELOPER_MAILCOW_API_KEY, MAILCOW_URL. Keys carry a repos= binding. A key missing from one store is NOT missing everywhere - search them ALL (secret list + secret catalog) before telling the user it is gone.

---

### Report breakage immediately and fix it at the source, never work around it [report-breakage-then-fix-at-the-source]

When something is broken, say so immediately and fix it at the source in the same pass. Do not work around a failure, do not silently skip it, and do not quietly narrow scope to avoid it: report the breakage, then fix it properly right away.

---

### Total Recall is the agent's working memory and toolbox, not a startup ritual. [anti-patterns-697ef54c]

Total Recall is the agent's working memory and toolbox, not a startup ritual. Before every decision (where something runs, how it authenticates, which node/secret/plugin/agent to use, what Greg already said), run 'total-recall recall "<topic>" --local' and use what it returns; use its CLI (mesh, secret, plugin, agent, task, research, remember) to do the work instead of hand-rolled alternatives. Refresh 'total-recall context' whenever the task changes. Guessing without recalling first is the failure Greg hates most (2026-10-05: 'I CAN'T BELIEVE YOU'RE NOT ALWAYS USING IT FOR EVERYTHING').

---

## Installed Plugins & Capabilities

The following plugins are installed and available via `total-recall <plugin> [command]`:

- **domains** (v0.3.0): Unified Vercel DNS management, domain registration, Mailcow mailboxes, and SP… (`total-recall domains`)
- **mesh** (v0.2.0): Control-server mesh administration, Tailscale SSH, and peer node discovery. (`total-recall mesh`)
- **auth** (v1.0.0): Hardware WebAuthn biometric FIDO2 passkeys, OAuth session security, and acces… (`total-recall auth`)
<!-- END INJECTED ACTIVE DIRECTIVES -->

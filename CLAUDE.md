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

### Email only ARRIVES if BOTH directions exist: OUTBOUND = a SMTP2GO-VERIFIED sender domain (SPF... [email-needs-both-outbound-sender-and-inbound-mx-mailbox]

Email only ARRIVES if BOTH directions exist: OUTBOUND = a SMTP2GO-VERIFIED sender domain (SPF 'v=spf1 include:spf.smtp2go.com ~all', DKIM CNAME '<selector>._domainkey.<domain> -> dkim.smtp2go.net', return-path CNAME '<rpath>.<domain> -> return.smtp2go.net'); INBOUND = MX '<domain> -> mail.ultrachat.app' AND the domain+mailbox created in Mailcow. A verified sender alone bounces. Always 'dig MX <domain>' and check the Mailcow mailbox before declaring mail fixed. SMTP2GO free plan caps at 5 senders.

---

### NEVER ask the user for a credential before searching EVERY Total Recall secrets store. [never-ask-for-a-secret-before-searching-all-tr-stores]

NEVER ask the user for a credential before searching EVERY Total Recall secrets store. The store is chosen by brain/cwd and DIFFERS per repo: global = ~/.agent/skills/total-recall/config/secrets.enc (list it with: TR_SECRETS_BRAIN=/Users/greg/.agent/skills/total-recall total-recall secret list), workspace = /Users/greg/Github/.agents/skills/total-recall/config/secrets.enc, and per-repo <repo>/.agent/skills/total-recall/config/secrets.enc. Known provider keys: VERCEL_API_TOKEN, VERCEL_TEAM_ID, SMTP2GO_API_KEY, DEVELOPER_SMTP2GO_API_KEY, MAILCOW_API_KEY, DEVELOPER_MAILCOW_API_KEY, MAILCOW_URL. Keys carry a repos= binding. A key missing from one store is NOT missing everywhere - search them ALL (secret list + secret catalog) before telling the user it is gone.

---

### Report breakage immediately and fix it at the source, never work around it [report-breakage-then-fix-at-the-source]

When something is broken, say so immediately and fix it at the source in the same pass. Do not work around a failure, do not silently skip it, and do not quietly narrow scope to avoid it: report the breakage, then fix it properly right away.

---

### CRM system email (Gro/deepseek-crm, Field CRM/crm) is sent with system_mail=True and ONLY works... [verify-crm-email-at-the-provider-never-trust-the-ui]

CRM system email (Gro/deepseek-crm, Field CRM/crm) is sent with system_mail=True and ONLY works via the SMTP2GO relay. send_email raises 'Platform mail requires the configured SMTP2GO relay' when no relay key/sender is configured, and /api/auth/forgot-password SWALLOWS that error yet still returns success ('...a reset link has been sent'). NEVER trust that UI text. Prove delivery at the provider: SMTP2GO POST /v3/activity/search (look for a 'processed' then 'delivered' event from the configured sender) plus the recipient mailbox message count. If nothing appears there, the mail did not send.

---

### The total-recall domains (Holy MX) plugin resolves VERCEL_API_TOKEN via 'total-recall auth... [domains-plugin-token-brain-and-align-stub]

The total-recall domains (Holy MX) plugin resolves VERCEL_API_TOKEN via 'total-recall auth secret get VERCEL_API_TOKEN', which follows TR_SECRETS_BRAIN. It defaults to the workspace store and wrongly reports the token missing; export TR_SECRETS_BRAIN=<the store that holds it, e.g. /Users/greg/.agent/skills/total-recall> and set the team via 'domains settings set --team-id <VERCEL_TEAM_ID>' (a team-scoped token returns an empty domain list without it). Its 'mail align' subcommand is a STUB that fabricates DKIM keys and a fake MX - NEVER run it; use set/record-add with the real provider records.

---

### Mailcow (mail.ultrachat.app) API auth comes ONLY from its own DB api table. [mailcow-api-key-lives-in-its-own-db-table]

Mailcow (mail.ultrachat.app) API auth comes ONLY from its own DB api table. If that table is empty, EVERY MAILCOW_API_KEY/DEVELOPER_MAILCOW_API_KEY in Total Recall is rejected with 'authentication failed'. Mint a key by inserting into the mailcow api table (api_key, allow_from='', skip_ip_check=1, access='rw', active=1) on the droplet, then store it in Total Recall. Manage domains/mailboxes with POST /api/v1/add/domain and /api/v1/add/mailbox using the X-API-Key header.

---

### Total Recall is the agent's working memory and toolbox, not a startup ritual. [anti-patterns-697ef54c]

Total Recall is the agent's working memory and toolbox, not a startup ritual. Before every decision (where something runs, how it authenticates, which node/secret/plugin/agent to use, what Greg already said), run 'total-recall recall "<topic>" --local' and use what it returns; use its CLI (mesh, secret, plugin, agent, task, research, remember) to do the work instead of hand-rolled alternatives. Refresh 'total-recall context' whenever the task changes. Guessing without recalling first is the failure Greg hates most (2026-10-05: 'I CAN'T BELIEVE YOU'RE NOT ALWAYS USING IT FOR EVERYTHING').

---

### Total Recall and plugins first [total-recall-and-plugins-first]

Use Total Recall and its plugins first for every task and decision: recall context, discover the owner and use its CLI before other tools.

---

## Installed Plugins & Capabilities

Use Total Recall and plugins first. Discover operations with `total-recall plugin library --json`, inspect the owner CLI help, then use its CLI.

Namespaces below run as `total-recall <namespace> [command]`; declarations do not prove provider readiness.

Composed commands: `total-recall composable-cli library --json`.

- **auth** v1.0.0 · active · `auth` · 10 operations: Hardware WebAuthn biometric FI
- **cli-agents** v0.1.0 · active · `cli-agents` · 5 operations: Discover installed CLI agents
- **code-quality** v0.2.0 · active · `code-quality` · 6 operations: Fail-closed deterministic code
- **composable-cli** v0.2.0 · active · `composable-cli` · 12 operations: Dynamic agent command composit
- **creative-search** v2.1.0 · active · `csearch` · 8 operations: SearXNG-powered creative metas
- **decision** v0.2.0 · active · `decision` · 5 operations: Typed decisions (choice, binar
- **deploy** v0.1.0 · active · `deploy` · 10 operations: Zero-downtime multi-provider d
- **design** v0.2.0 · active · `design` · 4 operations: Design system synthesis, token
- **domains** v0.3.0 · active · `domains` · 51 operations: Unified Vercel DNS management,
- **dsh** v1.1.0 · active · `dsh` · 5 operations: DeepSeek Harness (DSH) integra
- **git-sentinel** v1.2.0 · active · `git-sentinel` · 2 operations: Worktree hygiene, branch inspe
- **image-generator** v0.2.0 · active · `image-generator` · 2 operations: Visual asset studio for brandi
- **maps** v0.1.0 · active · `maps` · 7 operations: Location and mapping tools for
- **mesh** v0.2.0 · active · `mesh` · 18 operations: Control-server mesh administra
- **okf** v0.1.0 · active · `okf` · 4 operations: Open Knowledge Framework schem
- **openwiki** v0.1.0 · active · `openwiki` · 4 operations: Multi-repo knowledge graph and
- **operator-alerts** v1.1.0 · active · `alerts` · 4 operations: Operator alert dispatcher acro
- **phone** v0.1.0 · active · `phone` · 13 operations: Telephony, direct line invento
- **phone-companion** v0.3.0 · active · `phone-companion` · 4 operations: Gro CRM mobile companion (http
- **security** v0.3.0 · active · `security` · 20 operations: Machine and device security as
- **signing** v0.3.0 · active · `signing` · 4 operations: Digital agreement signing engi
- **skill-manager** v1.2.0 · active · `skill-manager` · 5 operations: Conservative skill optimizatio
- **sticker-generator** v1.0.0 · active · `sticker-generator` · 7 operations: High-quality sticker generator
- **stripe** v0.1.1 · active · `stripe` · 7 operations: Payment processing, checkout s
- **system-monitor** v1.2.0 · active · `system-monitor` · 2 operations: Host load and memory telemetry
- **text** v0.1.0 · active · `text` · 9 operations: Direct SMS/MMS messaging, numb
- **tickets** v0.1.0 · active · `tickets` · 9 operations: Tiered ticket types, holds, re
- **tr-transcribe** v0.2.0 · active · `tr-transcribe` · 2 operations: Speech-to-text audio file tran
- **translator** v0.1.0 · active · `translator` · 6 operations: Automated multilingual transla
- **user-automations** v1.0.0 · active · `user-automations` · 1 operations: Shows installed scheduled plug
<!-- END INJECTED ACTIVE DIRECTIVES -->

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
## Total Recall task routing

Before taking action, run `total-recall context "task description" --action <actions>` using the installed CLI (in a source checkout: `node bin/total-recall.mjs context ...`). Read the complete returned capsule and require ready:true. Unknown rule applicability is conservatively required. If it exits 2, stop: the required set exceeds its budget; inspect overflow and explicitly raise the budget or curate applicability before action.

Refresh at every changed task, action or project, and after a memory/skill edit. Do not infer applicability from semantic similarity. CLI retrieval is local and works without the server. Skills have compact entrypoints; load only relevant references. Canonical vault writes use the validated CLI.

Do not act from this bootstrap alone.

---

### Total Recall is the agent's working memory and toolbox, not a startup ritual. [anti-patterns-697ef54c]

Total Recall is the agent's working memory and toolbox, not a startup ritual. Before every decision (where something runs, how it authenticates, which node/secret/plugin/agent to use, what Greg already said), run 'total-recall recall "<topic>" --local' and use what it returns; use its CLI (mesh, secret, plugin, agent, task, research, remember) to do the work instead of hand-rolled alternatives. Refresh 'total-recall context' whenever the task changes. Guessing without recalling first is the failure Greg hates most (2026-10-05: 'I CAN'T BELIEVE YOU'RE NOT ALWAYS USING IT FOR EVERYTHING').
<!-- END INJECTED ACTIVE DIRECTIVES -->

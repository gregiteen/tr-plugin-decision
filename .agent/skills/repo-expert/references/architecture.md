---
name: repo-expert
description: >-
  Use this skill when you need to understand codebase architecture, file
  structure, and runtime topology. MANDATORY: You MUST read the full SKILL.md
  file before executing.
repo_scoped: true
repository_id: "tr-plugin-decision"
generated_at: 2026-10-26T01:58:29.443Z
generated_from: tr-plugin-decision
---

# tr-plugin-decision — Codebase Architecture

> White-label Total Recall decision plugin: typed decisions (choice, yes/no, score) from a System One decision model with confidence gates, fallbacks and SSSS decision records; the layout engine for composing UI from SSSS documents.

> **Auto-generated** by `npx total-recall skill generate-expert`. Regenerate anytime to stay current.

## Stack

- **Languages**: Markdown (17 files), JavaScript (14 files)
- **Module system**: module
- **Package manager**: npm

## Directory Structure

```
core/  (1 items)
docs/
  projects/
    in-progress/  (1 items)
openwiki/  (6 items)
registry/
  extensions/  (1 items)
skills/
  decision/  (1 items)
src/  (5 items)
test/  (6 items)
ui/  (2 items)
```

## Agent Skills

- **cli-agents**: "Use this skill when discovering, authenticating, dispatching or coordinating terminal coding agents, including Codex, Claude Code, Antigravity, Gemini and other installed CLIs, or propagating their shared orchestration instructions. Read the full skill before dispatch; verify each CLI's account, permissions and output contract."
- **code-mode**: "Use this skill when working on the Code Mode Infrastructure, sandbox VFS, or instruction-led architecture. MANDATORY: You MUST read the full SKILL.md file before executing."
- **code-quality**: "Use this skill before committing, pushing, or deploying, and whenever fixing errors surfaced by a quality gate. Runs THIS repo's own gates — which may be TypeScript, ESLint, Biome, flake8/mypy, SSSS conformance, contract tests, or grep-enforced invariants — as a background job, then reads the report. Every repo's gate list differs: read this repo's config.json before assuming a command exists. MANDATORY: You MUST read the full SKILL.md file before executing."
- **database**: "Use this skill when inspecting or changing a repository's persistence model, schemas, migrations, queries, projections, or recovery path. Read the repository-specific database skill and code before acting."
- **deploy**: "Use this skill when preparing, executing, or verifying a deployment. Discover the current repository's release process and read its local deploy skill before changing a live environment."
- **email**: "Use this skill when inspecting or changing email delivery, inbound mail, accounts, templates, or provider configuration. Discover the active repository's email architecture and credentials policy."
- **frontend-design**: Guidance for distinctive, intentional visual design when building new UI or reshaping an existing one. Helps with aesthetic direction, typography, and making choices that don't read as templated defaults.
- **marketing**: "Use this skill for a repository's marketing workflows, campaigns, audience capture, consent, and messaging. Ground strategy and execution in the current project's requirements and integrations."
- **meta-harness**: Meta Harness & Agent Management Layer to orchestrate and delegate tasks across all connected IDE harnesses (Antigravity, Claude Code, Codex, Gemini, Ollama) and the computer generally.
- **plugins**: Create, validate, install, run, and share Total Recall plugins. Use when a user wants a plugin that adds a useful command, scheduled task, agent context, or SSSS memory category.
- **project-management**: Manage five-file project docs, trackers, GitHub issues and reviews.
- **push**: Use this skill before pushing tr-plugin-decision to GitHub. Pushing main is a release, because `total-recall plugin install <git url>` clones the default branch. Runs the tests on the Mac mini, the white-label scan and the manifest check, keeps versions in step, tags and pushes.
- **repo-expert**: Use this skill when you need to understand codebase architecture, file
- **research**: "Use this skill when queueing, searching, and managing long-horizon background research projects via the Total Recall REST API."
- **security**: "Use this skill when performing security audits, reviewing code for vulnerabilities, hardening APIs, or establishing security practices. Trigger on: 'security audit', 'vulnerability', 'path traversal', 'command injection', 'XSS', 'CSRF', 'auth bypass', 'secret management', 'token rotation', 'hardening'. MANDATORY: You MUST read the full SKILL.md file before executing."
- **skill**: "Use this skill when creating, auditing, or modifying any skill in the .agent/skills/ ecosystem. MANDATORY: You MUST read the full SKILL.md file before executing."
- **ssss**: "Inspect, validate, implement, or change SSSS primitives, registries, kernel commands, VFS/security adapters, events, projections, multilingual semantic runtime, generative UI, bundles, and host adapters. MANDATORY: Read this file before editing SSSS files or code."
- **start**: "Use this skill when the user types /start or opens a new session in any repository. Runs the Total Recall brief (npx total-recall brief), reports what matters, then follows the repository's own start skill when it has one. MANDATORY: read fully before executing."
- **test**: "Use this skill when running the Total Recall Test Suite. MANDATORY: You MUST read the full SKILL.md file before executing."
- **total-recall**: Operate Total Recall memory, instructions, plugin discovery and runtime; route auth/secrets, OpenWiki, CRM and mesh work to their owning plugins.
- **typesafe-jev**: "Use this skill when an app feature has to DECIDE something rather than WRITE something: classify, route, triage, yes/no checks, pick one of N options, score on an ordered scale, dedupe/match, or gate an automatic action on confidence. Covers TypeSafe's Jev decision model (via OpenRouter): when to use it instead of a generative LLM, request/response shape, key and model resolution, confidence gates, fallbacks and tests. Read the repository's own overlay skill (e.g. <repo>-jev) for its decision points and settings. MANDATORY: You MUST read the full SKILL.md file before executing."

## Config Files

- **package.json scripts**: ssss, test, export, validate
- .env.example
- AGENTS.md
- CLAUDE.md
- INSTRUCTIONS.md

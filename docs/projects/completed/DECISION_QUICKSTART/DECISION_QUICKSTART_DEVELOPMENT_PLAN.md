# DECISION_QUICKSTART — Development Plan

> **Project Prefix**: `DECISION_QUICKSTART`
> **Kanban State**: ✅ Completed
> **Author**: Codex
> **Date**: 2026-11-21
> **Based on audit**: DECISION_QUICKSTART_AUDIT.md (Complete, eebb216)

---

## Original documentation work

1. Record the owner README baseline and verify the installed namespace.
2. Capture `total-recall decision sets validate docs/projects/in-progress/DECISION_QUICKSTART/decision-example.md --json` and keep [Local CLI screenshot](quickstart.png) inside this project.
3. Add the safe first workflow and the practical workflow to the owner README.
4. Check the relative links, evidence file and local Git diff. Leave the change for local review.

## Current verification and handoff

1. Confirm the supplied Mac mini worktree matches the integrated source and run `total-recall code-quality run --tier full --json`. Record the tested revision and the outcomes of SSSS conformance, plugin compliance and the full test suite.
2. Run the audit checker and the README validation command. Review the screenshot and README links. Put the `decision/default` profile and Auth credential prerequisites next to the practical workflow and verify its documented effects against the CLI. Live provider calls remain subject to separate authorization.
3. After verification, move the project and its evidence to `completed/`, update the README links and runnable command, and validate the new path. Submit the verified diff for harness review and commit. Release to the default branch follows the owner's release approval process.

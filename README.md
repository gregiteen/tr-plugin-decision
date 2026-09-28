# tr-plugin-decision

White-label Total Recall decision plugin: typed decisions (choice, yes/no, score) from a System One decision model with confidence gates, fallbacks and SSSS decision records; the layout engine for composing UI from SSSS documents.

Status: planning. See `docs/projects/` for the audit, PRD, architecture, development plan and tracker.

Install into a Total Recall brain: `total-recall plugin install <git url of this repo>`.
State lives in `vault/` as SSSS documents (`npm test` replays the SSSS conformance fixtures and round-trips the vault).

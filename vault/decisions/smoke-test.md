---
type: "decision_questions"
title: "Smoke Test"
description: "A smoke test question set for verifying the decision plugin is operational."
timestamp: 2026-07-02T00:00:00Z
id: "smoke_test"
questions: {"system_ready":{"type":"noul","criteria":"Is this system operational and ready to process requests?"}}
gates: {"system_ready":0.7}
fallback: "human_review"
owner: "decision_plugin"
---
A smoke test question set for verifying the decision plugin is operational.
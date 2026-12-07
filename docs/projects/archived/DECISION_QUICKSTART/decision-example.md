---
type: decision_questions
id: quickstart-demo
owner: local-demo
fallback: review
questions:
  route:
    type: choice
    criteria: Which review queue should get the example task?
    options: [inbox, review]
gates:
  route: 0.8
---

Synthetic question set for offline validation.

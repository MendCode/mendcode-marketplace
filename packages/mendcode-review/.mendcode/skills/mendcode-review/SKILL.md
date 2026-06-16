---
name: mendcode-review
description: Use for evidence-backed code review of MendCode or project changes, especially package/runtime/config changes.
---

# MendCode Review

Review behavior, not only diffs.

Checklist:

- Read touched files and callers.
- Check tests covering the affected path.
- Verify public CLI/docs match runtime behavior.
- Flag package safety issues: blocked paths, unsigned or mismatched digests, destructive actions, auth/session/cache leakage.
- Report findings before summaries.

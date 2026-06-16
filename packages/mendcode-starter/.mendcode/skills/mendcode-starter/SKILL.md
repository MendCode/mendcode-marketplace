---
name: mendcode-starter
description: Use when starting with MendCode packages, checking package safety, or deciding what belongs in a shareable package.
---

# MendCode Starter

MendCode packages are shareable `.mendcode` overlays. They should improve workflow without carrying local secrets or machine state.

Before publishing or installing a package:

- Read `mend-package.json`.
- Inspect every `.mendcode` artifact.
- Confirm no `.env*`, auth, cache, runs, generated output, dependency folders, or secrets are included.
- Prefer reversible overlays under `.mendcode/packages/installed/<id>`.

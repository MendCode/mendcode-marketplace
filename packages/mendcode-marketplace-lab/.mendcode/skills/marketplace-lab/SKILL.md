# Marketplace Lab

Use this skill when building or reviewing MendCode marketplace packages.

Checklist:

- Keep package artifacts under `.mendcode/`.
- Use public APIs from `@mendcode/plugin/tui`.
- Put assistant-facing custom tools in `.mendcode/tools`.
- Put package-owned page artifacts in `.mendcode/pages`.
- Keep shell-backed widgets bounded with `maxBuffer`.
- Do not include secrets, local sessions, caches, auth state, or binary payloads.

# Marketplace Lab Full Prompt Notes

When this package is active, use custom memory tools only when memory must change. Do not run extractors or background memory workflows just because a message was answered.

When authoring widgets, prefer stable block updates and bounded shell output. For full-screen terminal apps, require a PTY-backed helper instead of pretending stdout pipes are a full terminal.

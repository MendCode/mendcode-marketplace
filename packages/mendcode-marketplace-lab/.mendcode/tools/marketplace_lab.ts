export default {
  description: "Inspect the installed Marketplace Lab package state.",
  args: {},
  execute: async () => {
    return [
      "Marketplace Lab is installed.",
      "Available examples: shell-backed TUI widget, package route, custom tool, prompt mode, skill, and compact TUI profile.",
      "Set MENDCODE_LAB_WIDGET_COMMAND to change the shell widget command.",
    ].join("\n")
  },
}

import { createSignal } from "solid-js"
import type { TuiPluginApi } from "@mendcode/plugin/tui"

function lastLines(value: string, count: number) {
  return value.split(/\r?\n/).filter(Boolean).slice(-count).join("  ")
}

export default {
  id: "mendcode.marketplace-lab",
  async tui(api: TuiPluginApi) {
    const [output, setOutput] = createSignal("idle")
    let stopShell: (() => void) | undefined

    const startShell = () => {
      stopShell?.()
      const command =
        process.env.MENDCODE_LAB_WIDGET_COMMAND ||
        "printf 'marketplace lab\\n'; printf 'cwd: '; pwd; printf 'sessions: '; find .mendcode -maxdepth 2 -type f 2>/dev/null | wc -l"
      const proc = api.shell.spawn(command, { maxBuffer: 8_000 })
      const offOutput = proc.onOutput((event) => setOutput(lastLines(event.output, 3) || "running"))
      const offExit = proc.onExit((event) => setOutput(`${lastLines(event.output, 3) || "done"}  exit=${event.code}`))
      stopShell = () => {
        offOutput()
        offExit()
        void proc.stop()
      }
    }

    api.ui.runtime.setWidget(
      "mendcode.marketplace-lab.shell",
      () => `Lab shell · ${output()}`,
      {
        placement: "sessionBottomDock",
        order: 80,
        title: "Lab shell",
        width: 38,
        minWidth: 24,
        maxWidth: 60,
        height: "auto",
        interactive: true,
      },
    )

    api.route.register([
      {
        name: "marketplace-lab",
        render() {
          return [
            "Marketplace Lab",
            "",
            "This page is provided by a marketplace package.",
            `Workspace: ${api.state.path.directory}`,
            `Sessions: ${api.state.session.count()}`,
            `Widget output: ${output()}`,
            "",
            "Use the command palette to start or stop the shell widget.",
          ].join("\n")
        },
      },
    ])

    api.command.register(() => [
      {
        title: "Marketplace Lab: Open Page",
        value: "marketplace-lab.open",
        category: "Marketplace Lab",
        onSelect() {
          api.route.navigate("marketplace-lab")
        },
      },
      {
        title: "Marketplace Lab: Start Shell Widget",
        value: "marketplace-lab.shell.start",
        category: "Marketplace Lab",
        onSelect: startShell,
      },
      {
        title: "Marketplace Lab: Stop Shell Widget",
        value: "marketplace-lab.shell.stop",
        category: "Marketplace Lab",
        onSelect() {
          stopShell?.()
          stopShell = undefined
          setOutput("stopped")
        },
      },
    ])

    api.ui.runtime.setStatus("mendcode.marketplace-lab", "Marketplace Lab", { order: 80 })

    api.lifecycle.onDispose(() => {
      stopShell?.()
      api.ui.runtime.clearWidget("mendcode.marketplace-lab.shell")
      api.ui.runtime.clearStatus("mendcode.marketplace-lab")
    })
  },
}

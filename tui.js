/**
 * opencode-fold: one key expands or collapses reasoning and tool activity.
 *
 * OpenCode has no built-in "expand everything" command. What it does expose:
 *   - `session.toggle.thinking` switches every reasoning block on or off.
 *   - `session` `verbosity` (`low` / `medium` / `high`) decides how much tool
 *     activity is shown: `low` folds each run of tools and thoughts into a
 *     summary, `high` renders every tool call and opens the exploration and
 *     instruction groups.
 * Neither is readable from a plugin (the TUI context exposes `keymap.dispatch`
 * but no config state), so this plugin flips both keys in `cli.json` and lets
 * the TUI pick the edit up live. Individual tool-call bodies still open one
 * click at a time; the host keeps that state private.
 *
 *   expand   -> thinking: show + verbosity: high
 *   collapse -> thinking: hide + verbosity: low
 */
import { readFileSync, renameSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

const CONFIG_PATH =
  process.env.OPENCODE_CLI_CONFIG ??
  join(process.env.XDG_CONFIG_HOME ?? join(homedir(), ".config"), "opencode", "cli.json")

const EXPANDED = { thinking: "show", verbosity: "high" }
const COLLAPSED = { thinking: "hide", verbosity: "low" }

function parseConfig(text) {
  const current = JSON.parse(text)
  const session = current.session && typeof current.session === "object" ? current.session : {}
  return { current, session }
}

/**
 * Both keys must agree before a transcript counts as expanded. Reading the file
 * on every run keeps the plugin honest when the settings were changed from the
 * palette, `/settings`, or another editor.
 */
function isExpanded(session) {
  return session.thinking === "show" && session.verbosity === "high"
}

export default {
  id: "opencode.fold",
  setup(context) {
    const bind = typeof context.options?.bind === "string" ? context.options.bind : "alt+t"

    const toast = (message, variant = "info") =>
      context.ui.toast.show({ title: "Fold", message, variant, duration: 2000 })

    const write = (values) => {
      const { current, session } = parseConfig(readFileSync(CONFIG_PATH, "utf8"))
      const next = { ...current, session: { ...session, ...values } }
      // Atomic replace: the TUI watches this path and reloads on change, so a
      // half-written file would surface as a broken config.
      const temp = `${CONFIG_PATH}.${process.pid}.tmp`
      writeFileSync(temp, `${JSON.stringify(next, null, 2)}\n`, { mode: 0o600 })
      renameSync(temp, CONFIG_PATH)
    }

    /**
     * `cli.json` can be JSONC and `OPENCODE_CLI_CONFIG_CONTENT` can outrank the
     * file. In both cases the host's own reasoning toggle is still available and
     * persists the setting itself.
     */
    const degrade = (error) => {
      context.keymap.dispatch("session.toggle.thinking")
      toast(`cli.json is not writable (${error.message}); toggled reasoning only`, "warning")
    }

    const apply = (values, label) => {
      if (process.env.OPENCODE_CLI_CONFIG_CONTENT) {
        degrade(new Error("OPENCODE_CLI_CONFIG_CONTENT overrides cli.json"))
        return
      }
      try {
        write(values)
        toast(label)
      } catch (error) {
        degrade(error)
      }
    }

    const toggle = () => {
      if (process.env.OPENCODE_CLI_CONFIG_CONTENT) {
        degrade(new Error("OPENCODE_CLI_CONFIG_CONTENT overrides cli.json"))
        return
      }
      try {
        const { session } = parseConfig(readFileSync(CONFIG_PATH, "utf8"))
        const expanded = isExpanded(session)
        apply(expanded ? COLLAPSED : EXPANDED, expanded ? "Collapsed reasoning and tools" : "Expanded reasoning and tools")
      } catch (error) {
        degrade(error)
      }
    }

    context.keymap.layer(() => ({
      mode: "global",
      commands: [
        {
          id: "fold.toggle",
          title: "Fold: toggle reasoning and tools",
          group: "Fold",
          bind,
          palette: true,
          run: toggle,
        },
        {
          id: "fold.expand",
          title: "Fold: expand reasoning and tools",
          group: "Fold",
          palette: true,
          run: () => apply(EXPANDED, "Expanded reasoning and tools"),
        },
        {
          id: "fold.collapse",
          title: "Fold: collapse reasoning and tools",
          group: "Fold",
          palette: true,
          run: () => apply(COLLAPSED, "Collapsed reasoning and tools"),
        },
      ],
    }))
  },
}

# opencode-fold

English · [中文](./README.zh-CN.md)

One key to fold or unfold reasoning and tool activity in the [OpenCode](https://opencode.ai) TUI.

OpenCode has no built-in "expand everything" command. It exposes two settings that come close:

- `session.thinking` — show or hide every reasoning block.
- `session.verbosity` — `low` folds each run of tools and thoughts into one summary, `medium` renders every tool call, `high` renders every tool call and opens the exploration / instruction groups.

The plugin flips both together, so `alt+t` is a single expand ⇄ collapse switch.

| State | `session.thinking` | `session.verbosity` |
| --- | --- | --- |
| expanded | `show` | `high` |
| collapsed | `hide` | `low` |

## Install

Copy or link this directory into the global plugin directory (discovered automatically):

```bash
ln -s "$PWD" ~/.config/opencode/plugins/opencode-fold
```

Or declare it in `~/.config/opencode/cli.json` — a CLI-only plugin stays active even against a remote server:

```json
{
  "plugins": [
    { "package": "/home/you/code/opencode-fold", "options": { "bind": "alt+t" } }
  ]
}
```

Use one of the two, not both. Run `/reload` (or restart the TUI) after installing.

## Usage

| Entry | Effect |
| --- | --- |
| `alt+t` | toggle expand ⇄ collapse |
| palette `Fold: expand reasoning and tools` | force expand |
| palette `Fold: collapse reasoning and tools` | force collapse |

`bind` is configurable through plugin `options`; the default `alt+t` does not collide with a built-in binding.

## How it works

The TUI plugin context has no config accessor (only `keymap.dispatch`), so the plugin reads and rewrites `~/.config/opencode/cli.json` directly and lets the TUI's file watcher apply the change live:

- The file is read on every run, so manual edits from `/settings` or the palette cannot desync the toggle.
- Writes go through a temp file plus `rename`, so the watcher never sees a half-written config.
- Only `session.thinking` and `session.verbosity` are touched; every other field (`$schema`, `theme`, `diffs`, `attention`, …) is preserved.

Fallback: when `cli.json` is JSONC, or `OPENCODE_CLI_CONFIG_CONTENT` is set, the plugin cannot write the file. It then dispatches the built-in `session.toggle.thinking` command (reasoning only) and shows a warning toast.

## Known limits

- Per-session state is not possible: `session.thinking` / `session.verbosity` are client-wide settings, and the built-in per-session expansion state lives in the session component's private memory with no keybind or plugin entry point. One toggle affects every session.
- Individual tool-call bodies (arguments and output) still open one click at a time. `high` guarantees one row per tool call and opens the exploration / instruction groups, but does not unfold each detail body.

## Compatibility

Built and tested against OpenCode v2.4.6. Uses public plugin APIs only: `context.keymap.layer`, `context.keymap.dispatch`, `context.ui.toast`.

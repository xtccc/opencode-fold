# opencode-fold

[English](./README.en.md) · 中文

在 [OpenCode](https://opencode.ai) TUI 里用一个键展开 / 收起思考块与工具活动。

OpenCode 没有内建的「全部展开」命令，最接近的是两个设置：

- `session.thinking`：显示 / 隐藏所有思考块。
- `session.verbosity`：`low` 把每串工具调用和思考折成一条摘要；`medium` 逐条渲染工具调用；`high` 逐条渲染并自动展开 exploration / instruction 分组。

本插件把两者绑在一起，`alt+t` 就是一个「展开 ⇄ 收起」开关。

| 状态 | `session.thinking` | `session.verbosity` |
| --- | --- | --- |
| 展开 | `show` | `high` |
| 收起 | `hide` | `low` |

## 安装

复制或软链到全局插件目录（OpenCode 自动发现）：

```bash
ln -s "$PWD" ~/.config/opencode/plugins/opencode-fold
```

或在 `~/.config/opencode/cli.json` 里声明——作为 CLI 本地插件，连接远端服务器时也生效：

```json
{
  "plugins": [
    { "package": "/home/you/code/opencode-fold", "options": { "bind": "alt+t" } }
  ]
}
```

两种方式只用一种，别同时装两份。装完执行一次 `/reload`（或重开 TUI）。

## 用法

| 入口 | 作用 |
| --- | --- |
| `alt+t` | 展开 ⇄ 收起 |
| 命令面板 `Fold: expand reasoning and tools` | 强制展开 |
| 命令面板 `Fold: collapse reasoning and tools` | 强制收起 |

键位可通过插件 `options.bind` 修改；默认的 `alt+t` 与内置键位不冲突。

## 实现方式

TUI 插件上下文拿不到配置值（只有 `keymap.dispatch`），所以插件直接读改写 `~/.config/opencode/cli.json`，由 TUI 的文件 watcher 实时应用：

- 每次执行现读文件，所以在 `/settings`、命令面板里手动改过也不会状态错乱。
- 写入走临时文件 + `rename` 原子替换，watcher 不会读到半截配置。
- 只改 `session.thinking` 和 `session.verbosity`，其余字段（`$schema`、`theme`、`diffs`、`attention` …）原样保留。

回退：`cli.json` 是 JSONC（带注释 / 尾逗号）或设置了 `OPENCODE_CLI_CONFIG_CONTENT` 时无法写文件，插件改为 dispatch 内置的 `session.toggle.thinking`（只切思考块）并弹 warning。

## 已知限制

- 做不到 per-session：`session.thinking` / `session.verbosity` 是客户端全局设置，内建的按 session 展开状态只存在 session 组件的私有内存里，没有 keybind、slash 或插件入口。一次切换影响所有 session。
- 单条工具调用的详情体（参数 / 输出）仍需逐条点击展开。`high` 保证工具调用逐条渲染、分组自动打开，但不会把每条详情铺开。

## 兼容性

在 OpenCode v2.4.6 上开发并实测。只使用公开插件 API：`context.keymap.layer`、`context.keymap.dispatch`、`context.ui.toast`。

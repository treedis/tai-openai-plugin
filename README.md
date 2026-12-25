# TAI Vision for ChatGPT and Codex

An OpenAI plugin that connects ChatGPT and Codex to the Treedis MCP server
(`https://treedis.com/mcp`). It has the same four skills as the Claude plugin
(`treedis/tai-claude-plugin`).

## Files

- `plugin/plugin.json`: the listing text, the starter prompts and the review
  test cases.
- `plugin/mcp.json`: the MCP server and its sign-in (OAuth with a Client ID
  Metadata Document, `cimd`). It asks for `read:cw` and `write:cw`, never
  `delete:cw`.
- `scripts/build.mjs`: makes `build/treedis-tai/` and
  `build/tai-openai-plugin.zip`.

The skills and the icon are **not** in this repo. The build takes them from
`../tai-claude-plugin`, so there is one copy to edit. Another place: set
`CLAUDE_PLUGIN_REPO`.

## Build

```bash
node scripts/build.mjs
```

The build stops when a text is longer than OpenAI allows, a link or a file is
missing, a test case names a tool that is not in `mcp-tools.json`, or a skill
names Claude.

## Test

1. Open https://chatgpt.com/plugins, then **Add > Upload plugin archive**.
2. Choose `build/tai-openai-plugin.zip`.
3. Sign in to Treedis, start a new chat, type `@` and choose TAI Vision.

## Rules for changes

- Change a skill in `treedis/tai-claude-plugin`, then build here again.
- Raise `version` in `plugin/plugin.json` for each new upload.
- No credentials in this repo. The reviewer account goes only into the OpenAI
  dashboard.

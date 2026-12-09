# Session for Herdr

A Herdr panel with live stats for the Claude Code session in the focused tab: context use,
tokens, cost and time, tool calls, and the MCP servers, tools and skills it has loaded.

![Session](preview.png)

## Install with your agent

Paste this into Claude Code (or another coding agent) running in Herdr:

```text
Install the Herdr mod from https://github.com/BoazBaaz/herdr-session: read its RECIPE.md and every file first, copy mods/session/ into ~/.config/herdr-app/mods/ (rename it as RECIPE.md describes if "session" is taken), run herdr-app check on it, then set Claude Code's statusLine in ~/.claude/settings.json to {"type": "command", "command": "node \"<absolute path to that folder>/statusline.js\""} using forward slashes; if a statusLine already exists, show it to me and ask before replacing it.
```

## Install by hand

macOS / Linux:

```sh
git clone --depth 1 https://github.com/BoazBaaz/herdr-session /tmp/herdr-session
cp -r /tmp/herdr-session/mods/session ~/.config/herdr-app/mods/
herdr-app check ~/.config/herdr-app/mods/session
```

Windows (PowerShell):

```powershell
git clone --depth 1 https://github.com/BoazBaaz/herdr-session $env:TEMP\herdr-session
Copy-Item -Recurse $env:TEMP\herdr-session\mods\session $HOME\.config\herdr-app\mods\
herdr-app check $HOME\.config\herdr-app\mods\session
```

Then add the status line to `~/.claude/settings.json`, with your own home path:

```json
"statusLine": { "type": "command", "command": "node \"/home/you/.config/herdr-app/mods/session/statusline.js\"" }
```

It replaces any status line you had and prints nothing; it only feeds the panel. Until it is
set, the panel shows the exact line to add.

## Use

Open **Claude session stats** from the command palette, or add the panel to a layout:
`{ "type": "block", "content": { "mod": "session", "props": { "bare": true } } }`.
Stats appear after Claude Code's next reply.

## Needs

Herdr, Claude Code, and Node on the PATH.

## Uninstall

Delete `~/.config/herdr-app/mods/session/` and remove the `statusLine` entry from
`~/.claude/settings.json`.

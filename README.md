# Session for Herdr

A Herdr panel with live stats for the Claude Code session in the focused tab: context use,
tokens, cost and time, tool calls, and the MCP servers, tools and skills it has loaded.

## Install with your agent

Paste this into Claude Code (or another coding agent) running in Herdr:

```text
Install the Herdr mod github.com/BoazBaaz/herdr-session as its RECIPE.md says.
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

Last, add the panel beside Files and Changes, with a tab button. That takes a copy of your
layout and of `sheet-tabs`, as steps 4 and 5 under "Watch out" in [RECIPE.md](RECIPE.md) describe.
Installing with your agent does this for you.

## Use

The panel is a tab beside Files and Changes, toggled from the tab strip. It also opens from the
command palette: **Claude session stats**. Stats appear after Claude Code's next reply.

## Needs

Herdr, Claude Code, and Node on the PATH.

## Uninstall

Remove the `session` block from your layout and the Session button from your `sheet-tabs` copy,
delete `~/.config/herdr-app/mods/session/`, and remove the `statusLine` entry from
`~/.claude/settings.json`.

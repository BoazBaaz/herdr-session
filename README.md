# Session for Herdr

A Herdr panel with live stats for the Claude Code session in the focused tab.

Supports Windows and Claude Code only.

## Install

Paste this into Claude Code running in Herdr:

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod, doing every install step in its RECIPE.md: https://github.com/BoazBaaz/herdr-session
```

Or by hand, in PowerShell:

```powershell
Remove-Item -Recurse -Force $env:TEMP\herdr-session -ErrorAction Ignore; git clone --depth 1 https://github.com/BoazBaaz/herdr-session $env:TEMP\herdr-session
Copy-Item -Recurse -Force $env:TEMP\herdr-session\mods\session $HOME\.config\herdr-app\mods\
Remove-Item -Recurse -Force $env:TEMP\herdr-session; herdr-app check $HOME\.config\herdr-app\mods\session | Out-Host
```

Then add this to `~/.claude/settings.json` with your own user name, in forward slashes:

```json
"statusLine": { "type": "command", "command": "node \"C:/Users/you/.config/herdr-app/mods/session/statusline.js\"" }
```

Needs Node on the PATH.

## Uninstall

Close Herdr (it keeps the folder open), then delete `~/.config/herdr-app/mods/session/` and the
`statusLine` entry.

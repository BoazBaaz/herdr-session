# Session for Herdr

A Herdr panel with live stats for the Claude Code session in the focused tab: context, tokens,
cost, time, tool calls, and loaded MCP servers, tools and skills. Works with Claude Code only.

![Session](preview.png)

## Install

Paste this into Claude Code running in Herdr:

```text
Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/BoazBaaz/herdr-session
```

It reads [RECIPE.md](RECIPE.md), copies `mods/session/` into `~/.config/herdr-app/mods/`, sets
the status line and checks it.

Or by hand. On macOS or Linux:

```sh
git clone https://github.com/BoazBaaz/herdr-session
cp -R herdr-session/mods/session ~/.config/herdr-app/mods/
herdr-app check ~/.config/herdr-app/mods/session
```

On Windows, in PowerShell:

```powershell
git clone https://github.com/BoazBaaz/herdr-session
Copy-Item -Recurse herdr-session\mods\session $HOME\.config\herdr-app\mods\
herdr-app check $HOME\.config\herdr-app\mods\session | Out-Host
```

Then point Claude Code's status line at the mod in `~/.claude/settings.json`, with the full path
to your home folder (forward slashes on Windows too):

```json
"statusLine": { "type": "command", "command": "node \"/home/you/.config/herdr-app/mods/session/statusline.js\"" }
```

Needs Node on the PATH.

### Updating

`git pull` in the clone, then run the copy and check commands again; on Windows add `-Force` to
`Copy-Item`, which otherwise reports that `session` already exists. Herdr reloads the panel in
place. Don't symlink the folder: Herdr loads a linked mod but never reloads it.

## Uninstall

Delete `~/.config/herdr-app/mods/session/` and the `statusLine` entry. On Windows, close Herdr
first: it keeps the folder open.

## License

[MIT](LICENSE).

# Session

Live stats for the Claude Code session in the focused tab: context, tokens, cost, time, tool
calls, and loaded MCP servers, tools and skills.

![Session](preview.png)

## What you see

- Header: "Session", the model as a badge, the last update time.
- Sections: Context (tokens / limit, bar turns `blocked` above 60%, `ansi1` above 85%), Tokens,
  Cost & time, Tool calls (most used first), Loaded (MCP servers; tools and skills as folds),
  About (terminal, version, folder, session id).
- Without a Claude Code pane or snapshot, a hint with the status line to add.

## How it behaves

- Shows the focused tab's Claude Code pane, focused one first; updates after each reply.
- Docks as a 340px column on the right; the palette's **Claude session stats** opens it as a dialog.

## Built from

- `statusline.js`: Claude Code's status line. Prints nothing; writes `.snapshots/<HC_TERMINAL_ID>.json`
  (`v: 1`) from stdin and the new transcript lines. Errors go to `.statusline.log`.
- `main.js`: watches `.snapshots`, shows the snapshot of the focused tab's `claude-code` pane,
  deletes snapshots of closed terminals.
- `mod.json`: `place: right, size: 340`, a 400 × 0.8 dialog, the palette entry.

## Watch out

- Install:
  1. Copy and check, one command:
     - macOS / Linux: `git clone --depth 1 https://github.com/BoazBaaz/herdr-session /tmp/herdr-session && cp -r /tmp/herdr-session/mods/session ~/.config/herdr-app/mods/ && herdr-app check ~/.config/herdr-app/mods/session`
     - Windows: `git clone --depth 1 https://github.com/BoazBaaz/herdr-session $env:TEMP\herdr-session; Copy-Item -Recurse $env:TEMP\herdr-session\mods\session $HOME\.config\herdr-app\mods\; herdr-app check $HOME\.config\herdr-app\mods\session`
  2. If you are Claude Code, set `statusLine` in `~/.claude/settings.json` to
     `{ "type": "command", "command": "node \"<mod folder>/statusline.js\"" }` (forward slashes;
     ask first if one is set). Other agents: tell the person to add it to Claude Code.
- Renaming the folder: also change `MOD` in `main.js`, `args.name` in `mod.json` and the
  statusLine path.
- Snapshots stay in the hidden `.snapshots/`; another file there would reload the mod.

## Done when

- `herdr-app check` passes.
- After a Claude Code reply, the panel shows that session's numbers.

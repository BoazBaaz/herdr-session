# Session

Live stats for the Claude Code session in the focused tab: context, 5-hour usage limit, tokens, cost,
time, tool calls, and loaded MCP servers, tools and skills.

![Session](preview.png)

## What you see

- Header: a bar-chart icon (`session.svg`, tinted `muted`), "Session", the model as a badge, the
  last update time.
- Sections, each folding from its header: Context (tokens / limit, Claude Code's
  percentage, bar turns `blocked` above 60%, `ansi1` above 85%), Usage limit (5-hour
  percentage and reset time, same bar colors; Pro and Max plans only), Tokens, Cost & time,
  Tool calls (most used first), Loaded (MCP servers, failed ones with their error code; tools
  and skills as folds), About (terminal, version, folder, session id).
- Without a Claude Code pane or snapshot, a hint with the status line to add.

## How it behaves

- Shows the focused tab's Claude Code pane, focused one first; updates after each reply.
- Docks as a 340px column on the right; the palette's **Claude session stats** opens it as a dialog.

## Built from

- `statusline.js`: Claude Code's status line. Prints nothing; writes `.snapshots/<HC_TERMINAL_ID>.json`
  (`v: 2`) from stdin, including `rate_limits`, and the new transcript lines. Errors go to `.statusline.log`.
- `main.js`: watches `.snapshots`, shows the snapshot of the focused tab's `claude-code` pane,
  deletes snapshots of closed terminals.
- `mod.json`: `place: right, size: 340`, a 400 × 0.8 dialog, the palette entry.

## Watch out

- Claude Code only: the snapshot comes from its status line and transcript. As another agent,
  stop and tell the person. Needs Node on the PATH.
- `statusline.js` reads Claude Code's transcript (`transcript_path` from its status line input),
  outside the mod's folder. The mod runs no programs and makes no network calls.
- Install:
  1. Copy `mods/session/` into `~/.config/herdr-app/mods/` (the README's clone and copy
     commands). Copying over an earlier install of this mod is an update, not a name clash. If
     `mods/session` is a different mod, rename as below. On Windows, keep `| Out-Host` after
     `herdr-app check`: `herdr-app` is a GUI program, so without it PowerShell neither waits nor
     shows the result.
  2. Set `statusLine` in `~/.claude/settings.json` to
     `{ "type": "command", "command": "node \"<mod folder>/statusline.js\"" }` with the full path
     (forward slashes on Windows too). Ask first if one is set.
- Renaming the folder: also change `MOD` in `main.js`, `args.name` in `mod.json` and the
  statusLine path.
- Don't symlink the folder: Herdr loads a linked mod but never reloads it.
- Snapshots stay in the hidden `.snapshots/`; another file there would reload the mod.

## Done when

- `herdr-app check` passes.
- After a Claude Code reply, the panel shows that session's numbers.

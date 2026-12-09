# Session

A panel with live stats for the Claude Code session in the focused tab: context use, tokens,
cost and time, tool calls, and what is loaded (MCP servers, deferred tools, skills).

![Session](preview.png)

## What you see

Top to bottom, in the theme's colors, 13px text:

- **Header**, 42px high (32px with `props.bare`), 14px side padding: "Session"; the model as a
  10px badge with a border; the time of the last snapshot at 11px in `dim`, on the right.
- **Body**, scrolling, 14px padding and 14px between sections. Each section has an 11px `muted`
  title over a `border` line, then rows 20px high: label in `muted` on the left, value on the right.
  - **Context**: tokens in the window now at 20px semibold, `/ limit · n%` in `dim`, and a 6px bar
    on `raised`: `accent`, `blocked` above 60%, `ansi1` above 85%.
  - **Tokens**: input, output, cache write, cache read, total (in `foreground`, semibold),
    API requests, prompts, compactions.
  - **Cost & time**: cost at API rates, session time, API time, lines added and removed.
  - **Tool calls · n**: each tool and its count, most used first; "None yet" when empty.
  - **Loaded**: MCP servers and their names at 12px (failed in `ansi1`, pending in `blocked`);
    deferred tools, loaded schemas and skills as fold rows with ▸/▾.
  - **About**: terminal, Claude Code version, output style; folder and session id at 11px.
- No Claude Code pane in the focused tab: "No Claude Code session in this tab." One without a
  snapshot: how to set the status line, with the exact line in the terminal font on `raised`.
- As a card (no `bare`): radius 10, `background`, `border` outline, a line under the header.

## How it behaves

- Of the tab's Claude Code panes, focused first, it shows the first that has a snapshot.
- Updates when Claude Code redraws its status line (after each reply), and when focus moves.
- Clicking a fold row opens or closes its list. Agent statuses are not shown.
- It is a third tab of the workspace panel, beside Files and Changes: the tab strip's Session
  button selects it and shows the panel, a second click hides it, and each space remembers it
  like the other two. The command palette's **Claude session stats** also opens it as a 400px
  dialog, 80% of the window high.

## Built from

- **`statusline.js`**, Node, set as Claude Code's status line in `~/.claude/settings.json`:
  `"statusLine": { "type": "command", "command": "node \"<home>/.config/herdr-app/mods/session/statusline.js\"" }`.
  It prints nothing. Inside a Herdr terminal (`HC_TERMINAL_ID`) it reads only the transcript lines
  added since last time (`transcript_path` from stdin; the cursor is kept in the snapshot) and writes
  `.snapshots/<terminal>.json` next to itself atomically, only when what the panel shows changed.
  A different session id starts fresh. Errors go to `.statusline.log` in the mod folder.
- **`main.js`**: `watchFolder` on `.snapshots`, made first with `fs.mkdir`; `readTextFile`;
  `panes()` where `app === "claude-code"` in `focused().tab`; `terminals()` to delete snapshots of
  terminals that are gone (`fs.readdir`, `fs.unlink`), skipped while that list is empty;
  `appHome()` for paths, `settings().font_family` for the hint, `theme()`, `props().bare`,
  `checking()`; `Scrollbar.vertical` from gpui-base.
- **`mod.json`**: `place: none` (shown only where a layout puts it, like Files and Changes), a
  dialog overlay (400 × 0.8) and the palette entry `mod.open {name: "session"}`.
- **The panel tab**: in the layout, the block `{ "id": "session", "type": "block", "content":
  { "mod": "session", "props": { "bare": true } } }` in the `panel-body` stack, after `changes`.
  In a clone of `sheet-tabs` (`main.js`): `"session"` added to `enabled` when
  `findNode(layout(), "session")` finds that block (the welcome only offers Files and Changes);
  84 added to `panelWidths` and the session counted in `iconWidths`; and
  `panelButton("session", "Session", "mods/session/session.svg")` after the Changes button.
- **Snapshot contract**, `v: 1`: `terminal, session, cwd, model, version, outputStyle,
  context {used, limit}, cost {usd, sessionMs, apiMs, linesAdded, linesRemoved}, updated,
  stats {requests, prompts, compactions, tokens {input, output, cacheWrite, cacheRead},
  toolCalls, deferredTools, surfacedTools, mcpServers, failedMcpServers, pendingMcpServers, skills},
  cursor`. The panel ignores any other `v`.
- **Art**: `session.svg` (a bar chart), for a tab strip or menu that opens the panel.

## Watch out

- Assumes Node on the PATH and Claude Code with status line support. Installing is five steps,
  all of them needed:
  1. Copy `mods/session/` to `~/.config/herdr-app/mods/` (on a name clash, rename as below).
  2. `herdr-app check` it.
  3. In `~/.claude/settings.json`, set `statusLine` to
     `{ "type": "command", "command": "node \"<absolute mod folder>/statusline.js\"" }`, forward
     slashes. It replaces the person's status line: if one is set, show it and ask first.
  4. Put the panel in the workspace panel, never in a column of its own. If the shown layout
     is a shipped one, clone it first: `herdr-app do layout.clone '{"name":"<shown layout>"}'`.
     Add the layout block from Built from to its `panel-body` stack, after `changes`, and save
     with `layout.set`. Remove any other block with `mod: "session"` (an earlier install may
     have docked one).
  5. Give it a tab button: `herdr-app do mod.clone '{"name":"sheet-tabs","as":"my-sheet-tabs"}'`,
     make the `sheet-tabs` changes from Built from in the clone (and change its
     `mods/sheet-tabs/` paths to `mods/my-sheet-tabs/`), then point the layout's `sheet-tabs`
     block at `my-sheet-tabs`. Skip this if the layout's tab strip already has a Session button.
- Snapshots must stay in a hidden folder: saving any other file under `mods/` reloads the mod.
- Renaming the folder (a name clash on import): change `MOD` in `main.js`, `args.name` in
  `mod.json`, and the statusLine path. Otherwise the script writes to the new folder while the
  panel watches the old one.
- Snapshots are deleted only while a copy of the panel is alive; a copy starts the first time it
  shows. Snapshots include the session's folder path: don't copy `.snapshots/` when sharing
  (`.gitignore` leaves it, the log, `gpui-kit.d.ts` and `jsconfig.json` out).
- Local terminals only; remote panes (`machine/t7`) are skipped.
- Session time only changes when something else shown changes, to avoid waking the panel.

## Done when

- `herdr-app check ~/.config/herdr-app/mods/session` passes.
- `echo '{"session_id":"x","model":{"display_name":"M"}}' | HC_TERMINAL_ID=trecipe node statusline.js`
  prints nothing and writes `.snapshots/trecipe.json` with `"v":1`; with the panel open, it is
  deleted the next time a terminal opens or closes.
- The tab strip shows Files, Changes and Session; Session opens the panel on its tab, and a
  second click hides it. `layout()` has no other block with `mod: "session"`.
- After a Claude Code reply in a Herdr pane, the panel shows that session's numbers.

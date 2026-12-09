// Stats for the Claude Code session in the focused tab. statusline.js, run as Claude Code's
// status line, writes one snapshot per Herdr terminal into .snapshots/ in this mod's folder.
import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, Scrollbar } from "gpui-base";
import { focused, panes, terminals, appHome, readTextFile, watchFolder, theme, props, settings, checking } from "herdr";
import * as fs from "fs/promises";

const VERSION = 2;
// This mod's folder name; a mod cannot ask for it (import.meta is empty). Renaming the folder
// means changing this, mod.json's palette entry, and the statusLine path in Claude's settings.
const MOD = "session";

export default class Session extends View {
  init(_props, cx) {
    this.mod = `${appHome()}/mods/${MOD}`.replace(/\\/g, "/");
    this.snapshots = `${this.mod}/.snapshots`;
    this.live = null;
    this.key = null;
    this.text = null;
    this.snapshot = null;
    this.open = {};
    this.collapsed = {};
    if (checking()) return;
    cx.spawn(async (cx) => {
      // Watching a folder that does not exist fails: make it before the first snapshot does.
      await fs.mkdir(this.snapshots, { recursive: true }).catch(error => console.log(`session: ${error}`));
      for (;;) {
        // Uses cx every pass: it throws once this copy is closed or reloaded, ending the loop.
        await cx.sleep(0);
        // Start watching before reading, so a write in between still wakes the next wait.
        const watch = watchFolder(this.snapshots);
        await this.refresh(cx);
        try { await watch; } catch {
          // Every watch slot is taken: poll instead.
          await cx.sleep(30000);
        }
      }
    });
  }

  // Claude Code terminals in the focused tab, the focused one first. Local only: snapshots are.
  candidates() {
    const f = focused();
    const claude = panes().filter(p => p.tab === f?.tab && p.terminal && p.app === "claude-code" && !p.terminal.includes("/"));
    return claude.sort((a, b) => (b.terminal === f?.terminal) - (a.terminal === f?.terminal)).map(p => p.terminal);
  }

  // Shows the first candidate with a snapshot; redraws when that or the candidates changed.
  async refresh(cx) {
    const candidates = this.candidates(), key = candidates.join(","), moved = key !== this.key;
    this.key = key;
    let text = null;
    for (const terminal of candidates) {
      text = await readTextFile(`${this.snapshots}/${terminal}.json`).catch(() => null);
      if (text) break;
    }
    // Focus moved again while reading: the newer refresh shows its own tab.
    if (key !== this.key || (text === this.text && !moved)) return;
    this.text = text;
    this.snapshot = null;
    try {
      const snapshot = text && JSON.parse(text);
      if (snapshot?.v === VERSION) this.snapshot = snapshot;
    } catch (error) { console.log(`session: bad snapshot: ${error}`); }
    cx.notify();
  }

  // Deletes snapshots of terminals that are gone. Only a snapshot's own terminal writes it,
  // so a gone terminal's file can never come back.
  async prune(live) {
    const names = await fs.readdir(this.snapshots).catch(() => []);
    for (const name of names) {
      // A .json.tmp is a write that never got renamed.
      const terminal = name.replace(/\.json(\.tmp)?$/, "");
      if (terminal !== name && !live.has(terminal)) {
        await fs.unlink(`${this.snapshots}/${name}`).catch(error => console.log(`session: deleting ${name} failed: ${error}`));
      }
    }
  }

  render(cx) {
    if (!checking()) {
      // Focus moving to another tab or pane changes nothing on disk: re-read then.
      if (this.candidates().join(",") !== this.key) cx.spawn(async (cx) => this.refresh(cx));
      // An empty list is the core not answering yet, not every terminal gone.
      const live = terminals().map(t => t.address);
      if (live.length && live.join(",") !== this.live) {
        this.live = live.join(",");
        cx.spawn(async () => this.prune(new Set(live)));
      }
    }
    const t = theme(), bare = props()?.bare === true, snapshot = this.snapshot;
    return v_flex().id("session").size_full().min_h(0).overflow_hidden().text_color(t.foreground).text_size(13)
      .when(!bare, el => el.rounded(10).bg(t.background).border_1().border_color(t.border))
      .child(h_flex().h(bare ? 32 : 42).flex_none().px(14).gap(8).items_center()
        .when(bare, el => el.text_size(12.5))
        .when(!bare, el => el.border_b(1).border_color(t.border))
        .child(svg(`mods/${MOD}/session.svg`).size(bare ? 13 : 14).flex_none().text_color(t.muted))
        .child((bare ? div().font_medium() : div().font_semibold()).child("Session"))
        .when(Boolean(snapshot?.model), el => el.child(div().px(5).py(1).rounded(4).border_1().border_color(t.border).text_size(10).text_color(t.muted).child(snapshot.model)))
        .child(div().flex_1())
        .when(Boolean(snapshot), el => el.child(div().text_size(11).text_color(t.dim).child(new Date(snapshot.updated).toLocaleTimeString()))))
      .child(div().flex_1().min_h(0).relative()
        .child(v_flex().id("session-body").absolute().inset_0().overflow_y_scroll().px(14).pb(14).gap(14)
          .children(snapshot ? this.sections(snapshot, t) : this.empty(t)))
        .child(Scrollbar.vertical("session-body").absolute().inset_0()));
  }

  empty(t) {
    if (!this.key) return [div().pt(8).text_color(t.dim).child("No Claude Code session in this tab.")];
    const script = `${this.mod}/statusline.js`;
    return [
      div().pt(8).text_color(t.dim).child("No snapshot yet. It appears after Claude Code's next reply, once its status line runs this mod's script. In ~/.claude/settings.json:"),
      div().p(8).rounded(6).bg(t.raised).text_size(11).font_family(settings().font_family ?? "JetBrains Mono").child(`"statusLine": { "type": "command", "command": "node \\"${script}\\"" }`),
    ];
  }

  sections(snapshot, t) {
    const { stats, context, cost } = snapshot, { tokens } = stats;
    const total = tokens.input + tokens.output + tokens.cacheWrite + tokens.cacheRead;
    // Claude Code's own percentage; worked out from the tokens when it is missing.
    const ratio = context.percent != null ? Math.min(1, context.percent / 100)
      : context.limit && context.used != null ? Math.min(1, context.used / context.limit) : 0;
    const tools = Object.entries(stats.toolCalls).sort((a, b) => b[1] - a[1]);
    const calls = tools.reduce((sum, [, count]) => sum + count, 0);
    const limits = snapshot.limits ?? {};

    return [
      this.section("context", "Context", t, [
        h_flex().items_end().gap(6)
          .child(div().text_size(20).font_semibold().child(context.used == null ? "–" : tokenCount(context.used)))
          .child(div().pb(3).text_color(t.dim).child(context.limit ? `/ ${tokenCount(context.limit)} · ${Math.round(ratio * 100)}%` : "tokens")),
        context.limit ? this.bar(ratio, t) : null,
      ]),
      this.section("limit", "Usage limit", t, limits.fiveHour
        ? [this.limit("5-hour", limits.fiveHour, t)]
        : [div().text_color(t.dim).child("Not reported. Claude Code sends this for Pro and Max plans, after the first reply.")]),
      this.section("tokens", "Tokens", t, [
        this.row("Input", tokenCount(tokens.input), t),
        this.row("Output", tokenCount(tokens.output), t),
        this.row("Cache write", tokenCount(tokens.cacheWrite), t),
        this.row("Cache read", tokenCount(tokens.cacheRead), t),
        this.row("Total", tokenCount(total), t, true),
        this.row("API requests", String(stats.requests), t),
        this.row("Prompts", String(stats.prompts), t),
        this.row("Compactions", String(stats.compactions), t),
      ]),
      this.section("cost", "Cost & time", t, [
        this.row("Cost (API rates)", cost.usd != null ? `$${cost.usd.toFixed(2)}` : "–", t),
        this.row("Session time", duration(cost.sessionMs), t),
        this.row("API time", duration(cost.apiMs), t),
        this.row("Lines", `+${cost.linesAdded} −${cost.linesRemoved}`, t),
      ]),
      this.section("tools", `Tool calls · ${calls}`, t, tools.length
        ? tools.map(([name, count]) => this.row(name, String(count), t))
        : [div().text_color(t.dim).child("None yet")]),
      this.section("loaded", "Loaded", t, [
        this.row("MCP servers", String(stats.mcpServers.length), t),
        ...stats.mcpServers.map(name => this.listItem(name, t)),
        ...stats.failedMcpServers.map(s => this.listItem(`${s.name} (failed${s.error ? `: ${s.error}` : ""})`, t, t.ansi1)),
        ...stats.pendingMcpServers.map(s => this.listItem(`${s.name} (pending)`, t, t.blocked)),
        this.foldRow("deferred", "Deferred tools", stats.deferredTools, t),
        this.foldRow("surfaced", "Schemas loaded", stats.surfacedTools, t),
        this.foldRow("skills", "Skills", stats.skills, t),
      ]),
      this.section("about", "About", t, [
        this.row("Terminal", snapshot.terminal, t),
        this.row("Claude Code", snapshot.version ?? "–", t),
        this.row("Output style", snapshot.outputStyle ?? "–", t),
        div().text_size(11).text_color(t.dim).truncate().child(snapshot.cwd ?? ""),
        div().text_size(11).text_color(t.dim).truncate().child(snapshot.session),
      ]),
    ];
  }

  // A header that folds its rows; every section starts open.
  section(id, title, t, children) {
    const open = !this.collapsed[id];
    return v_flex().gap(4).pt(4)
      .child(h_flex().id(`section-${id}`).gap(4).items_center().pb(2).border_b(1).border_color(t.border)
        .text_size(11).font_medium().text_color(t.muted).cursor_pointer().hover(s => s.text_color(t.foreground))
        .on_click((_e, cx) => { this.collapsed[id] = open; cx.notify(); })
        .child(div().w(10).text_color(t.dim).child(open ? "▾" : "▸"))
        .child(div().flex_1().min_w(0).truncate().child(title)))
      .when(open, el => el.children(children.filter(Boolean)));
  }

  bar(ratio, t) {
    const color = ratio > 0.85 ? t.ansi1 : ratio > 0.6 ? t.blocked : t.accent;
    return div().h(6).w_full().rounded(3).bg(t.raised).child(div().h_full().rounded(3).bg(color).w(`${(Math.min(1, ratio) * 100).toFixed(1)}%`));
  }

  // A window past its reset time is shown as empty: the snapshot is from before the reset.
  limit(label, window, t) {
    const reset = window.resetsAt != null && window.resetsAt <= Date.now();
    const percent = reset ? 0 : window.percent;
    const when = window.resetsAt == null ? "" : reset ? "reset" : `resets ${timeOfDay(window.resetsAt)}`;
    return v_flex().gap(3)
      .child(h_flex().h(20).gap(8).items_center()
        .child(div().flex_none().text_color(t.muted).child(label))
        .child(div().flex_1().min_w(0).truncate().text_size(11).text_color(t.dim).child(when))
        .child(div().flex_none().font_semibold().child(`${Math.round(percent)}%`)))
      .child(this.bar(percent / 100, t));
  }

  row(label, value, t, strong = false) {
    return h_flex().h(20).gap(8).items_center()
      .child(div().flex_1().min_w(0).truncate().text_color(strong ? t.foreground : t.muted).child(label))
      .child(div().flex_none().when(strong, el => el.font_semibold()).child(value));
  }

  listItem(text, t, color) {
    return div().pl(12).text_size(12).truncate().text_color(color ?? t.dim).child(text);
  }

  foldRow(id, label, names, t) {
    const open = Boolean(this.open[id]);
    return v_flex()
      .child(h_flex().id(`fold-${id}`).h(20).gap(8).items_center().rounded(4).cursor_pointer().hover(s => s.bg(t.hover))
        .on_click((_e, cx) => { this.open[id] = !open; cx.notify(); })
        .child(div().w(10).text_color(t.dim).child(open ? "▾" : "▸"))
        .child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(label))
        .child(div().flex_none().child(String(names.length))))
      .when(open, el => el.children([...names].sort().map(name => this.listItem(name, t))));
  }
}

function tokenCount(n) {
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e4) return `${(n / 1e3).toFixed(1)}k`;
  return n.toLocaleString();
}

function timeOfDay(ms) {
  const date = new Date(ms);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function duration(ms) {
  if (ms == null) return "–";
  const m = Math.floor(ms / 60000), h = Math.floor(m / 60);
  return h ? `${h}h ${m % 60}m` : m ? `${m}m ${Math.floor((ms % 60000) / 1000)}s` : `${Math.round(ms / 1000)}s`;
}

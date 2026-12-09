// @ts-nocheck: runs in Node as Claude Code's status line, not in Herdr.
// Prints nothing. Inside a Herdr terminal (HC_TERMINAL_ID) it writes the snapshot the session
// panel shows to .snapshots/<terminal>.json next to this file. Hidden files under mods/ do not
// reload the mod, and the panel deletes snapshots of terminals that are gone.
const fs = require("fs");
const path = require("path");

const VERSION = 2;
const SNAPSHOT_DIR = path.join(__dirname, ".snapshots");
// Outside SNAPSHOT_DIR, so logging does not wake the panel.
const ERROR_LOG = path.join(__dirname, ".statusline.log");

function logError(where, error) {
  try {
    const line = `${new Date().toISOString()} ${where}: ${error?.message ?? error}\n`;
    const full = fs.existsSync(ERROR_LOG) && fs.statSync(ERROR_LOG).size > 64 * 1024;
    (full ? fs.writeFileSync : fs.appendFileSync)(ERROR_LOG, line);
  } catch { }
}

function emptyStats() {
  return {
    requests: 0,
    prompts: 0,
    compactions: 0,
    tokens: { input: 0, output: 0, cacheWrite: 0, cacheRead: 0 },
    toolCalls: {},
    deferredTools: [],
    surfacedTools: [],
    mcpServers: [],
    failedMcpServers: [],
    pendingMcpServers: [],
    skills: [],
  };
}

function emptyCursor() {
  return { offset: 0, lastMessageId: null };
}

function applyDelta(list, added, removed) {
  const set = new Set(list);
  for (const name of added ?? []) set.add(name);
  for (const name of removed ?? []) set.delete(name);
  return [...set];
}

// Claude Code lists a failed server as { name, errorCode, error }, a pending one as its name.
function mcpStatus(servers) {
  return (servers ?? []).map(s => typeof s === "string"
    ? { name: s, error: null }
    : { name: s?.name ?? "?", error: s?.errorCode ?? s?.error ?? null });
}

// Typed prompts and slash commands; not tool results or injected context.
function isPrompt(entry) {
  if (entry.isMeta || entry.isCompactSummary) return false;
  const content = entry.message?.content;
  if (typeof content === "string") return !content.startsWith("<") || content.startsWith("<command-name>");
  return Array.isArray(content) && content.some(b => b.type === "text") && !content.some(b => b.type === "tool_result")
    && !content.some(b => b.type === "text" && b.text?.startsWith("[Request interrupted by user"));
}

function readEntry(stats, cursor, entry) {
  if (entry.isSidechain) return;
  if (entry.type === "assistant") {
    const message = entry.message ?? {};
    for (const block of message.content ?? []) {
      if (block.type === "tool_use") stats.toolCalls[block.name] = (stats.toolCalls[block.name] ?? 0) + 1;
    }
    // One response is split over several lines that repeat its usage.
    if (!message.usage || message.id === cursor.lastMessageId) return;
    cursor.lastMessageId = message.id;
    const usage = message.usage;
    stats.requests++;
    stats.tokens.input += usage.input_tokens ?? 0;
    stats.tokens.output += usage.output_tokens ?? 0;
    stats.tokens.cacheWrite += usage.cache_creation_input_tokens ?? 0;
    stats.tokens.cacheRead += usage.cache_read_input_tokens ?? 0;
  } else if (entry.type === "user") {
    if (isPrompt(entry)) stats.prompts++;
  } else if (entry.type === "system" && entry.subtype === "compact_boundary") {
    stats.compactions++;
  } else if (entry.type === "attachment") {
    const attachment = entry.attachment ?? {};
    if (attachment.type === "deferred_tools_delta") {
      stats.deferredTools = applyDelta(stats.deferredTools, attachment.addedNames, attachment.removedNames);
      stats.surfacedTools = applyDelta(stats.surfacedTools, attachment.surfacedNames, []);
      stats.failedMcpServers = mcpStatus(attachment.failedMcpServers);
      stats.pendingMcpServers = mcpStatus(attachment.pendingMcpServers);
    } else if (attachment.type === "mcp_instructions_delta") {
      stats.mcpServers = applyDelta(stats.mcpServers, attachment.addedNames, attachment.removedNames);
    } else if (attachment.type === "skill_listing") {
      stats.skills = attachment.isInitial ? [...(attachment.names ?? [])] : applyDelta(stats.skills, attachment.names, []);
    }
  }
}

// Reads only what was appended since the cursor; starts over if the transcript shrank.
// A new session has no transcript until its first message: that is empty stats, not an error.
function readTranscript(transcriptPath, previous) {
  if (!transcriptPath || !fs.existsSync(transcriptPath)) return { stats: emptyStats(), cursor: emptyCursor() };
  // Copies, so the caller can still compare against the previous snapshot.
  let stats = previous ? structuredClone(previous.stats) : emptyStats();
  let cursor = previous ? { ...previous.cursor } : emptyCursor();
  const size = fs.statSync(transcriptPath).size;
  if (size < cursor.offset) { stats = emptyStats(); cursor = emptyCursor(); }
  if (size === cursor.offset) return { stats, cursor };
  const buffer = Buffer.alloc(size - cursor.offset);
  const fd = fs.openSync(transcriptPath, "r");
  fs.readSync(fd, buffer, 0, buffer.length, cursor.offset);
  fs.closeSync(fd);
  // Stop at the last full line; a line still being written is read next run.
  const end = buffer.lastIndexOf(0x0a);
  if (end < 0) return { stats, cursor };
  for (const line of buffer.toString("utf8", 0, end).split("\n")) {
    if (!line) continue;
    try { readEntry(stats, cursor, JSON.parse(line)); } catch (error) { logError("transcript line", error); }
  }
  cursor.offset += end + 1;
  return { stats, cursor };
}

// Tokens in the context window now, or null before the first response.
function contextUsed(input) {
  const usage = input.context_window?.current_usage;
  return usage ? (usage.input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) : null;
}

// A subscription usage window; absent for API keys, before the first response and after it resets.
function usageLimit(window) {
  if (window?.used_percentage == null) return null;
  return { percent: window.used_percentage, resetsAt: window.resets_at != null ? window.resets_at * 1000 : null };
}

function readPrevious(file, session) {
  try {
    const previous = JSON.parse(fs.readFileSync(file, "utf8"));
    return previous.v === VERSION && previous.session === session ? previous : null;
  } catch { return null; }
}

// What the panel shows; the cursor and wall-clock session time alone are not a change.
function shown(snapshot) {
  const { updated, cursor, cost, ...rest } = snapshot;
  const { sessionMs, ...costRest } = cost;
  return JSON.stringify({ ...rest, cost: costRest });
}

function writeSnapshot(terminal, input) {
  const file = path.join(SNAPSHOT_DIR, `${terminal}.json`);
  const previous = readPrevious(file, input.session_id);
  const { stats, cursor } = readTranscript(input.transcript_path, previous);
  const cost = input.cost ?? {};
  const snapshot = {
    v: VERSION,
    terminal,
    session: input.session_id,
    cwd: input.workspace?.current_dir ?? input.cwd ?? null,
    model: input.model?.display_name ?? input.model?.id ?? null,
    version: input.version ?? null,
    outputStyle: input.output_style?.name ?? null,
    context: {
      used: contextUsed(input),
      limit: input.context_window?.context_window_size ?? null,
      percent: input.context_window?.used_percentage ?? null,
    },
    cost: {
      usd: cost.total_cost_usd ?? null,
      sessionMs: cost.total_duration_ms ?? null,
      apiMs: cost.total_api_duration_ms ?? null,
      linesAdded: cost.total_lines_added ?? 0,
      linesRemoved: cost.total_lines_removed ?? 0,
    },
    limits: {
      fiveHour: usageLimit(input.rate_limits?.five_hour),
    },
    updated: Date.now(),
    stats,
    cursor,
  };
  // Every write wakes the panel, so only write when what it shows changed. Keeping the old
  // cursor is safe: lines that changed nothing are read again with the same result.
  if (previous && shown(previous) === shown(snapshot)) return snapshot;
  fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
  fs.writeFileSync(file + ".tmp", JSON.stringify(snapshot));
  fs.renameSync(file + ".tmp", file);
  return snapshot;
}

const terminal = process.env.HC_TERMINAL_ID;
if (terminal) {
  try { writeSnapshot(terminal, JSON.parse(fs.readFileSync(0, "utf8"))); }
  catch (error) { logError("snapshot", error); }
}

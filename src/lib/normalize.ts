/**
 * Step 1 of the pipeline (runs in code, no model): parse and normalize messages.
 * - Accepts several Slack-export shapes
 * - Resolves authors via the members map when present
 * - Parses timestamps (ISO, Slack epoch float, epoch seconds/ms)
 * - Light Slack markup cleanup
 * - Assigns stable IDs m1..mN in chronological order
 * - Redacts sensitive values (see redact.ts)
 */

import { redact } from "./redact";
import type { NormMessage, RawExport, RawMessage } from "./types";

function resolveAuthor(m: RawMessage, members?: Record<string, string>): string {
  if (m.user_name) return String(m.user_name);
  if (m.username) return String(m.username);
  if (m.user) {
    const mapped = members?.[m.user];
    if (mapped) return mapped;
    return String(m.user);
  }
  return "unknown";
}

function parseTs(raw: RawMessage, index: number): { iso: string; epoch: number } {
  const ts = raw.ts;
  if (typeof ts === "string" && /^\d{4}-\d{2}-\d{2}T/.test(ts)) {
    const t = Date.parse(ts.endsWith("Z") || ts.includes("+") ? ts : ts + "Z");
    if (!Number.isNaN(t)) return { iso: new Date(t).toISOString(), epoch: t };
  }
  if (typeof ts === "string" || typeof ts === "number") {
    const n = Number(ts);
    if (!Number.isNaN(n) && n > 0) {
      // Slack epoch: seconds with fractional part. Guard against ms-sized values.
      const ms = n > 1e12 ? n : n * 1000;
      if (ms > 1e11 && ms < 4e12) {
        return { iso: new Date(ms).toISOString(), epoch: ms };
      }
    }
  }
  // Unparseable: keep ordering stable using a synthetic time near a reference point.
  const fallback = Date.UTC(2026, 0, 1, 0, 0, 0) + index * 1000;
  return { iso: new Date(fallback).toISOString(), epoch: fallback };
}

/** Clean common Slack markup so the model (and UI) see plain text. */
function cleanSlackMarkup(text: string): string {
  return text
    .replace(/<!channel>/g, "@channel")
    .replace(/<!here>/g, "@here")
    .replace(/<!date\^[^|]*\|([^|]*)\|[^>]*>/g, "$1")
    .replace(/<@([A-Z0-9]+)\|?([^>]*)>/g, (_m, id, name) => "@" + (name || id))
    .replace(/<@([A-Z0-9]+)>/g, "@$1")
    .replace(/<#([A-Z0-9]+)\|?([^>]*)>/g, (_m, id, name) => "#" + (name || id))
    .replace(/<https?:\/\/([^|>]+)\|([^>]+)>/g, "$2 ($1)")
    .replace(/<https?:\/\/([^>]+)>/g, "$1")
    .replace(/\*([^*\n]+)\*/g, "$1")
    .replace(/_([^_\n]+)_/g, "$1")
    .replace(/`([^`\n]+)`/g, "$1");
}

/** Extract the messages array from various export shapes. */
export function extractMessages(payload: unknown): { messages: RawMessage[]; members?: Record<string, string>; channelName?: string } {
  if (Array.isArray(payload)) {
    return { messages: payload as RawMessage[] };
  }
  const p = payload as RawExport;
  if (p && Array.isArray(p.messages)) {
    return { messages: p.messages, members: p.members, channelName: undefined };
  }
  if (p?.channel && Array.isArray(p.channel.messages)) {
    return { messages: p.channel.messages, members: p.members, channelName: p.channel.name };
  }
  throw new Error("Unrecognized export: expected a JSON array of messages or an object with a `messages` array.");
}

/**
 * Normalize an export into chronologically-ordered messages with IDs m1..mN.
 * Text stays as authored (for the citation panel); `redacted` marks messages
 * that contain sensitive values. Pipeline callers scrub before prompting.
 */
export function normalize(payload: unknown): { messages: NormMessage[]; channelName?: string } {
  const { messages: raw, members, channelName } = extractMessages(payload);
  const typed = raw.filter((m) => m && (m.text ?? m.type === "message"));

  const staged = typed.map((m, i) => {
    const { iso, epoch } = parseTs(m, i);
    const author = resolveAuthor(m, members);
    const cleaned = cleanSlackMarkup(String(m.text ?? ""));
    // Keep the ORIGINAL text for display/citations; flag messages that contain
    // sensitive values. The server scrubs a copy right before it hits the model.
    const { count } = redact(cleaned);
    const bot = Boolean(m.bot) || /bot|datadog|pagerduty|deploy/i.test(author);
    return { iso, epoch, author, text: cleaned, bot, redacted: count > 0 };
  });

  staged.sort((a, b) => a.epoch - b.epoch);

  const messages: NormMessage[] = staged.map((s, i) => ({
    id: `m${i + 1}`,
    ts: s.iso,
    epoch: s.epoch,
    author: s.author,
    text: s.text,
    bot: s.bot,
    redacted: s.redacted,
  }));

  return { messages, channelName };
}

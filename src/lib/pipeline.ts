/**
 * Server-side analysis pipeline.
 *
 * Multi-step, never one giant prompt:
 *   1. parse + normalize (code)
 *   2. timeline extraction   (Claude, structured JSON)
 *   3. root cause inference  (Claude, structured JSON)
 *   4. action item extraction (Claude, structured JSON)
 *   5. postmortem drafting   (Claude, Markdown)
 *
 * Fallback ladder — the demo never breaks:
 *   a. no ANTHROPIC_API_KEY / API error on the SAMPLE incident → pre-generated result
 *   b. API error on an uploaded incident → local heuristic result (mode: "local")
 *
 * Progress is streamed to the UI via SSE (see app/api/analyze/route.ts).
 */

import Anthropic from "@anthropic-ai/sdk";
import fallbackResult from "../../data/fallback-result.json";
import { normalize } from "./normalize";
import { redact } from "./redact";
import {
  actionItemsPrompt,
  postmortemPrompt,
  rootCausePrompt,
  timelinePrompt,
} from "./prompts";
import type {
  ActionItem,
  AnalysisResult,
  Confidence,
  NormMessage,
  Priority,
  ResultMode,
  RootCause,
  StreamEvent,
  StepId,
  Summary,
  TimelineEvent,
} from "./types";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5";

export interface PipelineOptions {
  payload: unknown; // raw export JSON
  isSample: boolean; // whether this is the bundled sample incident
  emit: (event: StreamEvent) => void;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Scrub sensitive values from a copy of the messages right before prompting. */
function scrub(messages: NormMessage[]): NormMessage[] {
  return messages.map((m) => ({ ...m, text: redact(m.text).text }));
}

function countRedactions(messages: NormMessage[]): number {
  return messages.reduce((n, m) => n + (m.redacted ? 1 : 0), 0);
}

/* ------------------------------------------------------------------ */
/* Robust JSON extraction from model output                            */
/* ------------------------------------------------------------------ */

function extractJson<T>(text: string): T {
  // Prefer fenced code block if present.
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fence ? fence[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON object found in model output");
  return JSON.parse(candidate.slice(start, end + 1)) as T;
}

/* ------------------------------------------------------------------ */
/* Claude step callers                                                 */
/* ------------------------------------------------------------------ */

async function callClaude(
  client: Anthropic,
  prompt: string,
  maxTokens = 4096,
): Promise<string> {
  const res = await client.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    messages: [{ role: "user", content: prompt }],
  });
  const text = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n");
  if (!text.trim()) throw new Error("Empty response from model");
  return text;
}

function normalizePhase(p: string): TimelineEvent["phase"] {
  const s = p.toLowerCase();
  if (s.startsWith("detect")) return "Detection";
  if (s.startsWith("escal")) return "Escalation";
  if (s.startsWith("mitig")) return "Mitigation";
  return "Resolution";
}

function normalizeConfidence(c: string): Confidence {
  const s = (c || "").toLowerCase();
  if (s.startsWith("high")) return "High";
  if (s.startsWith("med")) return "Medium";
  return "Low";
}

function normalizePriority(p: string): Priority {
  const s = (p || "").toUpperCase();
  if (s === "P0" || s === "P1" || s === "P2" || s === "P3") return s;
  return "P2";
}

/** Keep only message IDs that actually exist. */
function validIds(ids: unknown, all: Set<string>): string[] {
  if (!Array.isArray(ids)) return [];
  return ids.map(String).filter((id) => all.has(id));
}

/* ------------------------------------------------------------------ */
/* Local heuristic fallback (uploads without an API key)               */
/* ------------------------------------------------------------------ */

function localResult(messages: NormMessage[], startedAt: number): AnalysisResult {
  const ids = new Set(messages.map((m) => m.id));
  const first = messages[0];
  const last = messages[messages.length - 1];
  const incidentDate = (first?.ts ?? new Date().toISOString()).slice(0, 10);

  // Heuristic timeline: first alert-ish message, first escalation, first
  // mitigation keyword, last message.
  const alertIdx = messages.findIndex((m) =>
    /alert|page|p1|502|outage|incident/i.test(m.text),
  );
  const escIdx = messages.findIndex((m, i) =>
    i > 0 && /sev|escalat|declare|war room|incident channel/i.test(m.text),
  );
  const mitIdx = messages.findIndex((m) =>
    /rollback|revert|mitigat|hotfix|restart|disable|rolled back/i.test(m.text),
  );

  const pick = (i: number) => (i >= 0 ? messages[i] : null);
  const ev = (
    m: NormMessage | null,
    phase: TimelineEvent["phase"],
    title: string,
  ): TimelineEvent | null =>
    m
      ? {
          id: `e${Math.random().toString(36).slice(2, 9)}`,
          time: m.ts,
          phase,
          title,
          description: `${m.author}: ${m.text.slice(0, 140)}${m.text.length > 140 ? "…" : ""} [${m.id}]`,
          messageIds: validIds([m.id], ids),
        }
      : null;

  const timeline = [
    ev(pick(alertIdx), "Detection", "First alert detected"),
    ev(pick(escIdx), "Escalation", "Incident escalated"),
    ev(pick(mitIdx), "Mitigation", "Mitigation attempted"),
    ev(last, "Resolution", "Channel activity ends"),
  ].filter(Boolean) as TimelineEvent[];

  const rootCauseMessage =
    messages.find((m) => /root cause|caused by|because|due to/i.test(m.text)) ?? null;

  const actionCandidates = messages.filter((m) =>
    /we should|need to|action item|follow[- ]?up|todo|let's (fix|add|create)|i'?ll (open|file|create|take)/i.test(m.text),
  );

  const actionItems: ActionItem[] = actionCandidates.slice(0, 6).map((m, i) => ({
    id: `a${i + 1}`,
    title: m.text.slice(0, 100),
    owner: m.author,
    priority: i === 0 ? "P1" : "P2",
    dueDate: new Date(new Date(m.ts).getTime() + 14 * 86400000)
      .toISOString()
      .slice(0, 10),
    messageIds: [m.id],
  }));

  const rootCause: RootCause = {
    statement: rootCauseMessage
      ? `Stated in channel: "${rootCauseMessage.text.slice(0, 220)}" [${rootCauseMessage.id}]`
      : "Root cause not explicitly established in the channel — local heuristic could not infer it with confidence.",
    confidence: rootCauseMessage ? "Medium" : "Low",
    factors:
      actionCandidates.slice(0, 3).map((m) => ({
        title: m.text.slice(0, 60),
        description: `Raised by ${m.author} [${m.id}]`,
        confidence: "Low" as Confidence,
        messageIds: [m.id],
      })),
    unknowns: ["Full root-cause analysis requires the Claude pipeline (no API key configured)."],
  };

  const summary: Summary = {
    title: `Incident review — ${incidentDate}`,
    severity: "Unknown",
    durationMinutes: Math.max(
      1,
      Math.round((last.epoch - first.epoch) / 60000),
    ),
    impact: "Local heuristic mode: configure ANTHROPIC_API_KEY for a full impact analysis.",
    services: [],
    detectionTime: first?.ts ?? new Date().toISOString(),
    resolutionTime: last?.ts ?? new Date().toISOString(),
  };

  const md = [
    "## Summary",
    "",
    `_Local heuristic analysis (no API key configured)._${ ` [${first?.id ?? ""}]` }`,
    "",
    "## Impact",
    "",
    "- Configure `ANTHROPIC_API_KEY` for full impact extraction.",
    "",
    "## Timeline",
    "",
    ...timeline.map((e) => `- **${e.time.slice(11, 16)}** — ${e.title} [${e.messageIds[0]}]`),
    "",
    "## Root Cause",
    "",
    rootCause.statement,
    "",
    "## What Went Well",
    "",
    "- Channel export parsed and normalized successfully.",
    "",
    "## What Went Wrong",
    "",
    "- Model analysis unavailable — set `ANTHROPIC_API_KEY` and retry.",
    "",
    "## Action Items",
    "",
    "| Action | Owner | Priority | Due |",
    "| --- | --- | --- | --- |",
    ...actionItems.map((a) => `| ${a.title} | ${a.owner} | ${a.priority} | ${a.dueDate} |`),
    "",
  ].join("\n");

  return {
    summary,
    timeline,
    rootCause,
    actionItems,
    postmortem: md,
    meta: {
      mode: "local",
      model: null,
      messageCount: messages.length,
      redactedCount: countRedactions(messages),
      durationSec: (Date.now() - startedAt) / 1000,
      generatedAt: new Date().toISOString(),
      note: "No ANTHROPIC_API_KEY configured — ran the local heuristic analyzer.",
    },
  };
}

/* ------------------------------------------------------------------ */
/* Pre-generated fallback (sample incident)                            */
/* ------------------------------------------------------------------ */

function sampleFallback(
  messages: NormMessage[],
  startedAt: number,
  mode: ResultMode,
  note: string,
): AnalysisResult {
  const base = fallbackResult as AnalysisResult;
  return {
    ...base,
    meta: {
      mode,
      model: mode === "fallback" ? null : MODEL,
      messageCount: messages.length,
      redactedCount: countRedactions(messages),
      durationSec: (Date.now() - startedAt) / 1000,
      generatedAt: new Date().toISOString(),
      note,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Main pipeline                                                       */
/* ------------------------------------------------------------------ */

export async function runPipeline(opts: PipelineOptions): Promise<void> {
  const { payload, isSample, emit } = opts;
  const startedAt = Date.now();

  /* Step 1 — read & normalize (pure code) */
  emit({ type: "step", id: "read", status: "start" });
  const { messages } = normalize(payload);
  if (messages.length === 0) {
    emit({ type: "error", message: "No messages found in the export." });
    return;
  }
  const redactedCount = countRedactions(messages);
  emit({
    type: "meta",
    redactedCount,
    messageCount: messages.length,
    mode: "claude",
  });
  emit({
    type: "step",
    id: "read",
    status: "done",
    detail: `${messages.length} messages normalized · m1–m${messages.length}${redactedCount ? ` · ${redactedCount} redacted` : ""}`,
  });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  const safe = scrub(messages);
  const idSet = new Set(messages.map((m) => m.id));

  /* No API key → fallback ladder without calling the model */
  if (!apiKey) {
    emit({ type: "notice", message: "No ANTHROPIC_API_KEY — using built-in analysis." });
    return finishWithoutModel();
  }

  async function finishWithoutModel(): Promise<void> {
    const stepOrder: StepId[] = ["timeline", "rootcause", "actions", "draft"];
    for (const id of stepOrder) {
      emit({ type: "step", id, status: "start" });
      await sleep(350); // keep the animation readable
      emit({ type: "step", id, status: "done" });
    }
    const result = isSample
      ? sampleFallback(messages, startedAt, "fallback", "Pre-generated result for the sample incident (no API key).")
      : localResult(messages, startedAt);
    emit({ type: "meta", redactedCount, messageCount: messages.length, mode: result.meta.mode });
    emit({ type: "result", result });
  }

  const client = new Anthropic({ apiKey });

  try {
    /* Step 2 — timeline */
    emit({ type: "step", id: "timeline", status: "start" });
    const timelineRaw = extractJson<{ events: Array<Record<string, unknown>> }>(
      await callClaude(client, timelinePrompt(safe)),
    );
    const timeline: TimelineEvent[] = (timelineRaw.events ?? [])
      .map((e, i) => ({
        id: `e${i + 1}`,
        time: typeof e.time === "string" ? e.time : messages[0].ts,
        phase: normalizePhase(String(e.phase ?? "")),
        title: String(e.title ?? "Event").slice(0, 80),
        description: String(e.description ?? ""),
        messageIds: validIds(e.messageIds, idSet),
      }))
      .filter((e) => e.messageIds.length > 0)
      .slice(0, 20);
    emit({ type: "step", id: "timeline", status: "done", detail: `${timeline.length} events` });

    /* Step 3 — root cause */
    emit({ type: "step", id: "rootcause", status: "start" });
    const rcRaw = extractJson<Record<string, unknown>>(
      await callClaude(client, rootCausePrompt(safe)),
    );
    const rootCause: RootCause = {
      statement: String(rcRaw.statement ?? "Not established in channel."),
      confidence: normalizeConfidence(String(rcRaw.confidence ?? "Low")),
      factors: (Array.isArray(rcRaw.factors) ? rcRaw.factors : []).map((f) => {
        const factor = f as Record<string, unknown>;
        return {
          title: String(factor.title ?? "Factor"),
          description: String(factor.description ?? ""),
          confidence: normalizeConfidence(String(factor.confidence ?? "Low")),
          messageIds: validIds(factor.messageIds, idSet),
        };
      }),
      unknowns: (Array.isArray(rcRaw.unknowns) ? rcRaw.unknowns : []).map(String),
    };
    emit({ type: "step", id: "rootcause", status: "done", detail: rootCause.confidence + " confidence" });

    /* Step 4 — action items */
    emit({ type: "step", id: "actions", status: "start" });
    const aiRaw = extractJson<{ items: Array<Record<string, unknown>> }>(
      await callClaude(client, actionItemsPrompt(safe, messages[0].ts.slice(0, 10))),
    );
    const actionItems: ActionItem[] = (aiRaw.items ?? []).map((it, i) => ({
      id: `a${i + 1}`,
      title: String(it.title ?? "Action item").slice(0, 140),
      owner: String(it.owner ?? "Unassigned"),
      priority: normalizePriority(String(it.priority ?? "P2")),
      dueDate: /^\d{4}-\d{2}-\d{2}$/.test(String(it.dueDate))
        ? String(it.dueDate)
        : new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      messageIds: validIds(it.messageIds, idSet),
    }));
    emit({ type: "step", id: "actions", status: "done", detail: `${actionItems.length} items` });

    /* Step 5 — draft postmortem */
    emit({ type: "step", id: "draft", status: "start" });
    const postmortem = await callClaude(
      client,
      postmortemPrompt(
        safe,
        JSON.stringify({ timeline }),
        JSON.stringify({ rootCause }),
        JSON.stringify({ actionItems }),
      ),
      8000,
    );
    emit({ type: "step", id: "draft", status: "done" });

    /* Summary: derive deterministically from timeline + first/last messages */
    const detection = timeline.find((e) => e.phase === "Detection")?.time ?? messages[0].ts;
    const resolution =
      [...timeline].reverse().find((e) => e.phase === "Resolution")?.time ??
      messages[messages.length - 1].ts;
    const durationMinutes = Math.max(
      1,
      Math.round((Date.parse(resolution) - Date.parse(detection)) / 60000),
    );

    const summary: Summary = {
      title: (postmortem.match(/^## Summary\s*\n+([^\n]+)/m)?.[1] ?? "Incident postmortem")
        .replace(/\s*\[m\d+\]/g, "")
        .replace(/[*_`]/g, "")
        .trim()
        .slice(0, 120),
      severity: /sev[- ]?1/i.test(postmortem)
        ? "SEV-1"
        : /sev[- ]?2/i.test(postmortem)
          ? "SEV-2"
          : /sev[- ]?3/i.test(postmortem)
            ? "SEV-3"
            : "SEV-2",
      durationMinutes,
      impact:
        postmortem.match(/^## Impact\s*\n+([\s\S]*?)(?=\n## )/m)?.[1]
          ?.split("\n")
          .filter((l) => l.trim().startsWith("-"))
          .map((l) => l.replace(/^\s*-\s*/, "").replace(/\s*\[m\d+\]/g, ""))
          .join(" ")
          .slice(0, 400) ?? "",
      services: Array.from(
        new Set(
          safe
            .flatMap((m) =>
              (m.text.match(/\b(checkout-api|edge-gateway|payments?[- ]?svc|web-checkout|auth[- ]?svc|orders-db|api-gateway|billing[- ]?svc)\b/gi) ?? []),
            )
            .map((s) => s.toLowerCase().replace(/\s+/g, "-")),
        ),
      ).slice(0, 6),
      detectionTime: detection,
      resolutionTime: resolution,
    };

    const result: AnalysisResult = {
      summary,
      timeline,
      rootCause,
      actionItems,
      postmortem,
      meta: {
        mode: "claude",
        model: MODEL,
        messageCount: messages.length,
        redactedCount,
        durationSec: (Date.now() - startedAt) / 1000,
        generatedAt: new Date().toISOString(),
      },
    };
    emit({ type: "result", result });
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    emit({ type: "notice", message: `Model call failed (${reason}) — falling back.` });
    if (isSample) {
      const result = sampleFallback(
        messages,
        startedAt,
        "fallback",
        `Pre-generated result (API error: ${reason.slice(0, 120)}).`,
      );
      // Replay step completions so the UI animation still finishes cleanly.
      for (const id of ["timeline", "rootcause", "actions", "draft"] as StepId[]) {
        emit({ type: "step", id, status: "done", detail: "from cached result" });
      }
      emit({ type: "result", result });
    } else {
      for (const id of ["timeline", "rootcause", "actions", "draft"] as StepId[]) {
        emit({ type: "step", id, status: "done" });
      }
      emit({ type: "result", result: localResult(messages, startedAt) });
    }
  }
}

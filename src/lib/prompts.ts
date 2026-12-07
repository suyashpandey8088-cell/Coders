/**
 * All model prompts for the Postmortem AI pipeline live here.
 *
 * Pipeline design (multi-step, never one giant prompt):
 *   1. Parse + normalize messages        — pure code (normalize.ts), no prompt
 *   2. Extract timeline events           — TIMELINE_PROMPT
 *   3. Infer root cause + factors        — ROOT_CAUSE_PROMPT
 *   4. Extract action items              — ACTION_ITEMS_PROMPT
 *   5. Draft postmortem markdown         — POSTMORTEM_PROMPT (consumes steps 2–4)
 *
 * HARD RULE shared by every prompt: never state a fact that isn't supported
 * by cited messages. If uncertain → Low confidence + say what is unknown.
 */

import type { NormMessage } from "./types";

/** Render normalized messages as a compact, citable transcript for prompts. */
export function renderTranscript(messages: NormMessage[]): string {
  return messages
    .map((m) => {
      const t = m.ts.slice(11, 16); // HH:MM UTC
      const flag = m.bot ? " (bot)" : "";
      return `[${m.id}] ${t} ${m.author}${flag}: ${m.text}`;
    })
    .join("\n");
}

const CITATION_RULE = `
CITATION RULES (mandatory):
- Every factual claim MUST cite one or more message IDs using inline markers like [m14][m22].
- Never state a fact that is not directly supported by a cited message.
- Never invent timestamps, people, numbers, or events.
- If you are unsure, say so explicitly and mark confidence as "Low", and list what is unknown.
- Prefer the earliest message that supports each claim.
`.trim();

/**
 * Step 2 — timeline extraction.
 * Output: { events: [{ time, phase, title, description, messageIds }] }
 * Phases: Detection | Escalation | Mitigation | Resolution
 */
export function timelinePrompt(messages: NormMessage[]): string {
  return `You are analyzing an incident channel export. Extract the key timeline events.

${CITATION_RULE}

Rules for the timeline:
- Produce 8–16 events covering detection through resolution.
- "time" must be an ISO 8601 timestamp copied from a cited message.
- Assign exactly one phase per event: Detection, Escalation, Mitigation, or Resolution.
- Titles are short (≤8 words). Descriptions are 1–2 sentences with inline [mN] citations.
- Skip small talk; keep events that materially advanced the incident.

Return ONLY a JSON object: {"events":[{"time":"...","phase":"...","title":"...","description":"...","messageIds":["m1"]}]} with no other text.

TRANSCRIPT:
${renderTranscript(messages)}`;
}

/**
 * Step 3 — root cause + contributing factors.
 * Output: { statement, confidence, factors: [{title, description, confidence, messageIds}], unknowns }
 */
export function rootCausePrompt(messages: NormMessage[]): string {
  return `You are analyzing an incident channel export. Determine the root cause and contributing factors.

${CITATION_RULE}

Rules:
- "statement": 1–3 sentences naming the most likely root cause, with [mN] citations.
- "confidence": High | Medium | Low — based on how directly the messages establish causality.
- "factors": 2–5 contributing factors, each with title, 1–2 sentence description, its own confidence, and messageIds.
- "unknowns": array of things the channel never established (empty array if none). Be specific, e.g. "why the config review did not catch the pool size".
- If the messages never confirm a root cause, say the root cause is unconfirmed, set confidence Low, and put your best hypothesis in "factors" clearly labeled as a hypothesis.

Return ONLY a JSON object: {"statement":"...","confidence":"...","factors":[{"title":"...","description":"...","confidence":"...","messageIds":["m1"]}],"unknowns":["..."]} with no other text.

TRANSCRIPT:
${renderTranscript(messages)}`;
}

/**
 * Step 4 — action item extraction.
 * Output: { items: [{ title, owner, priority, dueDate, messageIds }] }
 */
export function actionItemsPrompt(messages: NormMessage[], incidentDate: string): string {
  return `You are analyzing an incident channel export. Extract concrete follow-up action items.

${CITATION_RULE}

Rules:
- Pull action items that were explicitly discussed, plus obvious ones directly implied by the root cause (cite the messages that justify them).
- "owner": a person's name if someone claimed or was assigned it in the channel; otherwise "Unassigned".
- "priority": P0 (prevent recurrence of same severity), P1 (high), P2 (medium), P3 (nice-to-have).
- "dueDate": YYYY-MM-DD. Base it on urgency discussed in channel; if none was discussed, default: P0 → +7 days, P1 → +14 days, P2/P3 → +30 days from the incident date ${incidentDate}.
- 4–8 items. Titles ≤12 words. Deduplicate near-identical items.

Return ONLY a JSON object: {"items":[{"title":"...","owner":"...","priority":"...","dueDate":"...","messageIds":["m1"]}]} with no other text.

TRANSCRIPT:
${renderTranscript(messages)}`;
}

/**
 * Step 5 — final postmortem draft in Markdown.
 * Consumes the structured outputs of steps 2–4 so the document stays consistent.
 * Output: Markdown with sections and inline [mN] citation markers.
 */
export function postmortemPrompt(
  messages: NormMessage[],
  timelineJson: string,
  rootCauseJson: string,
  actionItemsJson: string,
): string {
  return `You are writing a postmortem draft from an incident channel export. Write in clear, factual, blameless prose.

${CITATION_RULE}

Use EXACTLY these Markdown sections in this order:
## Summary
## Impact
## Timeline
## Root Cause
## What Went Well
## What Went Wrong
## Action Items

Rules:
- Summary: 2–4 sentences with [mN] citations.
- Impact: who/what was affected, duration, severity — numbers only if a message states them, each cited.
- Timeline: bullet list, one line per event: "- **HH:MM** — description [mN]".
- Root Cause: the root cause plus contributing factors; carry over confidence language honestly.
- What Went Well / What Went Wrong: 3–5 bullets each, every bullet cited.
- Action Items: Markdown table with columns | Action | Owner | Priority | Due | citing source messages in the Action cell.
- Inline citations use message IDs like [m14][m22] — never fabricate an ID.
- If something is unknown, write "Unknown — not established in the channel." rather than guessing.

Return ONLY the Markdown document, no preamble.

STRUCTURED TIMELINE:
${timelineJson}

STRUCTURED ROOT CAUSE:
${rootCauseJson}

STRUCTURED ACTION ITEMS:
${actionItemsJson}

TRANSCRIPT:
${renderTranscript(messages)}`;
}

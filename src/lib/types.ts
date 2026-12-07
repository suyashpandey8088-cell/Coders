/**
 * Shared domain types for Postmortem AI.
 * Used by both the server pipeline and the client dashboard.
 */

export type Phase = "Detection" | "Escalation" | "Mitigation" | "Resolution";
export type Confidence = "High" | "Medium" | "Low";
export type Priority = "P0" | "P1" | "P2" | "P3";

/** Raw message as it arrives in a Slack-style export (before normalization). */
export interface RawMessage {
  type?: string;
  ts?: string | number;
  user?: string;
  user_name?: string;
  username?: string;
  bot?: boolean;
  text?: string;
  [key: string]: unknown;
}

/** Raw export payload: accepts { messages }, a bare array, or Slack's { channel: { messages } }. */
export interface RawExport {
  channel?: { name?: string; messages?: RawMessage[] };
  members?: Record<string, string>;
  messages?: RawMessage[];
}

/** A message after normalization: stable ID, UTC ISO time, resolved author, redaction flag. */
export interface NormMessage {
  id: string; // m1, m2, ...
  ts: string; // ISO 8601 UTC
  epoch: number; // ms since epoch, for sorting
  author: string;
  text: string;
  bot: boolean;
  redacted: boolean;
}

export interface TimelineEvent {
  id: string;
  time: string; // ISO
  phase: Phase;
  title: string;
  description: string;
  messageIds: string[];
}

export interface ConfidenceClaim {
  title: string;
  description: string;
  confidence: Confidence;
  messageIds: string[];
}

export interface RootCause {
  statement: string;
  confidence: Confidence;
  factors: ConfidenceClaim[];
  unknowns: string[];
}

export interface ActionItem {
  id: string;
  title: string;
  owner: string;
  priority: Priority;
  dueDate: string; // YYYY-MM-DD
  messageIds: string[];
}

export interface Summary {
  title: string;
  severity: string;
  durationMinutes: number;
  impact: string;
  services: string[];
  detectionTime: string; // ISO
  resolutionTime: string; // ISO
}

export type ResultMode = "claude" | "fallback" | "local";

export interface ResultMeta {
  mode: ResultMode;
  model: string | null;
  messageCount: number;
  redactedCount: number;
  durationSec: number;
  generatedAt: string;
  note?: string;
}

export interface AnalysisResult {
  summary: Summary;
  timeline: TimelineEvent[];
  rootCause: RootCause;
  actionItems: ActionItem[];
  postmortem: string; // markdown with inline [mN] citation markers
  meta: ResultMeta;
}

/** SSE event names streamed by POST /api/analyze. */
export type StreamEvent =
  | { type: "step"; id: StepId; status: "start" | "done"; detail?: string }
  | { type: "meta"; redactedCount: number; messageCount: number; mode: ResultMode }
  | { type: "notice"; message: string }
  | { type: "result"; result: AnalysisResult }
  | { type: "error"; message: string };

export type StepId = "read" | "timeline" | "rootcause" | "actions" | "draft";

export const STEP_LABELS: Record<StepId, string> = {
  read: "Reading messages",
  timeline: "Building timeline",
  rootcause: "Identifying root cause",
  actions: "Extracting action items",
  draft: "Drafting postmortem",
};

export const STEP_DETAILS: Record<StepId, string> = {
  read: "",
  timeline: "",
  rootcause: "",
  actions: "",
  draft: "",
};

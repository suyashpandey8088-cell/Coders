"use client";

/**
 * Stage 2 — animated multi-step agent progress.
 * Steps flip pending → active → done as SSE events arrive.
 */

import { motion, useReducedMotion } from "framer-motion";
import { Check, Loader2, ShieldCheck } from "lucide-react";
import { STEP_LABELS, type StepId } from "@/lib/types";
import { cn } from "@/lib/utils";

export type StepState = "pending" | "active" | "done";

interface Props {
  steps: Record<StepId, StepState>;
  details: Partial<Record<StepId, string>>;
  notice: string | null;
}

const STEP_ORDER: StepId[] = ["read", "timeline", "rootcause", "actions", "draft"];

const STEP_HINTS: Record<StepId, string> = {
  read: "Parsing export · assigning m1–mN · redacting secrets",
  timeline: "Clustering events into Detection → Resolution phases",
  rootcause: "Correlating deploy notices, logs, and metrics",
  actions: "Pulling owners, priorities, and due dates",
  draft: "Writing sections with inline [mN] citations",
};

export function AnalysisStep({ steps, details, notice }: Props) {
  const reduce = useReducedMotion();
  const doneCount = STEP_ORDER.filter((id) => steps[id] === "done").length;
  const pct = Math.round((doneCount / STEP_ORDER.length) * 100);

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-5 py-16 bg-noise">
      <div aria-hidden className="aurora absolute inset-0 -z-10 opacity-60" />

      <div className="w-full max-w-lg">
        {/* header */}
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl btn-gradient text-white">
            {doneCount === STEP_ORDER.length ? (
              <Check className="h-5 w-5" />
            ) : (
              <Loader2 className="h-5 w-5 animate-spin" />
            )}
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em]">
            {doneCount === STEP_ORDER.length ? "Analysis complete" : "Analyzing incident"}
          </h1>
          <p className="mt-1.5 text-[13px] text-text-secondary font-mono">
            {doneCount}/{STEP_ORDER.length} steps · {pct}%
          </p>
        </div>

        {/* progress bar */}
        <div
          className="mt-6 h-1 w-full overflow-hidden rounded-full bg-surface-3"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Analysis progress"
        >
          <motion.div
            className="h-full rounded-full"
            style={{ background: "var(--accent-gradient)" }}
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ type: "spring", stiffness: 180, damping: 26 }}
          />
        </div>

        {/* steps */}
        <ol className="mt-8 space-y-3">
          {STEP_ORDER.map((id, i) => {
            const state = steps[id];
            return (
              <motion.li
                key={id}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: state === "pending" && i > doneCount + 1 ? 0.4 : 1, y: 0 }}
                transition={{ delay: reduce ? 0 : i * 0.05, duration: 0.4 }}
                className={cn(
                  "flex items-start gap-3.5 rounded-xl border px-4 py-3.5 transition-all duration-300",
                  state === "done" && "border-emerald-500/25 bg-emerald-500/[0.06]",
                  state === "active" &&
                    "border-accent-2/40 bg-accent-2/[0.06] shadow-[0_0_24px_rgba(139,92,246,0.12)]",
                  state === "pending" && "border-border bg-surface/60",
                )}
              >
                {/* status icon */}
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border">
                  {state === "done" && (
                    <motion.span
                      initial={reduce ? false : { scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 420, damping: 18 }}
                      className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white"
                    >
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </motion.span>
                  )}
                  {state === "active" && (
                    <Loader2 className="h-4 w-4 animate-spin text-accent-2" />
                  )}
                  {state === "pending" && (
                    <span className="h-1.5 w-1.5 rounded-full bg-text-tertiary" />
                  )}
                </span>

                {/* label */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={cn(
                        "text-[14px] font-medium tracking-tight",
                        state === "pending" ? "text-text-tertiary" : "text-text",
                      )}
                    >
                      {STEP_LABELS[id]}
                    </p>
                    {state === "done" && (
                      <span className="font-mono text-[10px] text-emerald-400">done</span>
                    )}
                    {state === "active" && (
                      <span className="font-mono text-[10px] text-accent-2 animate-pulse">
                        running
                      </span>
                    )}
                  </div>
                  <p
                    className={cn(
                      "mt-0.5 text-[12px] leading-snug",
                      state === "pending" ? "text-text-tertiary/60" : "text-text-secondary",
                    )}
                  >
                    {details[id] ?? (state !== "pending" ? STEP_HINTS[id] : "")}
                  </p>

                  {/* active step shimmer line */}
                  {state === "active" && !reduce && (
                    <motion.div
                      className="mt-2 h-px w-full origin-left overflow-hidden rounded bg-surface-3"
                      aria-hidden
                    >
                      <motion.div
                        className="h-full w-1/3"
                        style={{ background: "var(--accent-gradient)" }}
                        animate={{ x: ["-100%", "300%"] }}
                        transition={{ duration: 1.1, repeat: Infinity, ease: "linear" }}
                      />
                    </motion.div>
                  )}
                </div>
              </motion.li>
            );
          })}
        </ol>

        {/* redaction indicator + notice */}
        <div className="mt-6 flex flex-col items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/80 px-3 py-1 text-[11px] text-text-secondary">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Sensitive data redacted before analysis
          </span>
          {notice && (
            <motion.p
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-[11px] text-amber-400/90 font-mono text-center"
            >
              {notice}
            </motion.p>
          )}
        </div>
      </div>
    </div>
  );
}

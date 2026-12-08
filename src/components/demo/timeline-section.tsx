"use client";

/**
 * Interactive vertical timeline — color-coded by phase, reveals on scroll,
 * every event cites its source messages.
 */

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import type { AnalysisResult, Phase } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { hhmm } from "@/lib/utils";
import { CitationText } from "./citation-text";

interface Props {
  result: AnalysisResult;
  onCitation: (id: string) => void;
}

const PHASE_STYLES: Record<Phase, { color: string; bg: string; border: string; badge: "amber" | "red" | "accent" | "green" }> = {
  Detection: {
    color: "var(--phase-detection)",
    bg: "rgba(245, 158, 11, 0.1)",
    border: "rgba(245, 158, 11, 0.35)",
    badge: "amber",
  },
  Escalation: {
    color: "var(--phase-escalation)",
    bg: "rgba(244, 63, 94, 0.1)",
    border: "rgba(244, 63, 94, 0.35)",
    badge: "red",
  },
  Mitigation: {
    color: "var(--phase-mitigation)",
    bg: "rgba(99, 102, 241, 0.1)",
    border: "rgba(99, 102, 241, 0.4)",
    badge: "accent",
  },
  Resolution: {
    color: "var(--phase-resolution)",
    bg: "rgba(16, 185, 129, 0.1)",
    border: "rgba(16, 185, 129, 0.35)",
    badge: "green",
  },
};

function TimelineItem({
  event,
  index,
  onCitation,
}: {
  event: AnalysisResult["timeline"][number];
  index: number;
  onCitation: (id: string) => void;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const style = PHASE_STYLES[event.phase] ?? PHASE_STYLES.Detection;

  return (
    <motion.li
      ref={ref}
      initial={reduce ? false : { opacity: 0, y: 18 }}
      animate={inView || reduce ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay: reduce ? 0 : (index % 4) * 0.06, ease: [0.22, 1, 0.36, 1] }}
      className="relative grid grid-cols-[56px_24px_1fr] gap-x-3 md:grid-cols-[64px_28px_1fr]"
    >
      {/* time */}
      <time
        className="pt-4 text-right font-mono text-[12px] text-text-tertiary tabular-nums"
        dateTime={event.time}
      >
        {hhmm(event.time)}
      </time>

      {/* rail */}
      <div className="relative flex justify-center">
        <span
          className="absolute top-4 h-3 w-3 rounded-full border-2 z-10"
          style={{ borderColor: style.color, background: "var(--bg)" }}
          aria-hidden
        />
        <span className="absolute top-7 bottom-0 w-px bg-border" aria-hidden />
      </div>

      {/* card */}
      <div
        className="mb-4 mt-2 rounded-xl border p-4 transition-colors hover:border-border-strong"
        style={{ background: style.bg, borderColor: style.border }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={style.badge}>{event.phase}</Badge>
          <h3 className="text-[14px] font-medium tracking-tight">{event.title}</h3>
        </div>
        <p className="mt-1.5 text-[13px] leading-relaxed text-text-secondary">
          <CitationText text={event.description} onCitation={onCitation} />
        </p>
        {event.messageIds.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {event.messageIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onCitation(id)}
                className="cite"
                aria-label={`Open source message ${id}`}
              >
                {id}
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.li>
  );
}

export function TimelineSection({ result, onCitation }: Props) {
  const events = result.timeline;

  return (
    <section aria-labelledby="timeline-heading">
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-3">
        Timeline
      </p>
      <h1
        id="timeline-heading"
        className="mt-2 text-2xl md:text-3xl font-semibold tracking-[-0.025em]"
      >
        Incident timeline
      </h1>
      <p className="mt-2 max-w-xl text-[14px] text-text-secondary">
        {events.length} events across four phases. Every entry links to the
        messages that support it — click any <span className="cite">m1</span> chip.
      </p>

      {/* phase legend */}
      <div className="mt-5 flex flex-wrap gap-3">
        {(Object.keys(PHASE_STYLES) as Phase[]).map((p) => (
          <span key={p} className="inline-flex items-center gap-1.5 text-[11px] text-text-secondary">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: PHASE_STYLES[p].color }}
              aria-hidden
            />
            {p}
            <span className="font-mono text-text-tertiary">
              ({events.filter((e) => e.phase === p).length})
            </span>
          </span>
        ))}
      </div>

      {events.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-border-strong p-10 text-center">
          <p className="text-[14px] text-text-secondary">No timeline events extracted.</p>
          <p className="mt-1 text-[12px] text-text-tertiary">
            The model found no events it could cite — try a longer export.
          </p>
        </div>
      ) : (
        <ol className="relative mt-8">
          {events.map((e, i) => (
            <TimelineItem key={e.id} event={e} index={i} onCitation={onCitation} />
          ))}
        </ol>
      )}
    </section>
  );
}

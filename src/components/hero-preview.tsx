"use client";

import { motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, GitMerge, CheckCircle2, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const EVENTS = [
  { t: "14:02", phase: "Detection", title: "First alerts fire", color: "var(--phase-detection)" },
  { t: "14:08", phase: "Escalation", title: "Root cause: dropped zero", color: "var(--phase-escalation)" },
  { t: "14:15", phase: "Mitigation", title: "Revert PR #4824 merged", color: "var(--phase-mitigation)" },
  { t: "14:51", phase: "Resolution", title: "Resolved after 47 min", color: "var(--phase-resolution)" },
];

/** Floating glass product preview shown in the hero. */
export function HeroPreview() {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 32, rotateX: 8 }}
      animate={{ opacity: 1, y: 0, rotateX: 0 }}
      transition={{ duration: 0.9, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformPerspective: 1200 }}
      className="relative mx-auto w-full max-w-2xl"
    >
      {/* glow behind */}
      <div
        aria-hidden
        className="absolute -inset-8 rounded-[32px] opacity-60 blur-3xl"
        style={{ background: "var(--accent-gradient)", filter: "blur(60px)", opacity: 0.18 }}
      />

      <div className="glass relative rounded-2xl overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
        {/* window chrome */}
        <div className="flex items-center gap-2 border-b border-border px-4 h-10">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
          <span className="ml-3 font-mono text-[11px] text-text-tertiary">
            inc-2026-11-18-checkout-502 · postmortem
          </span>
          <span className="ml-auto flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
            <ShieldCheck className="h-3 w-3" /> Cited
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 p-5">
          {/* mini timeline */}
          <ol className="relative space-y-4 before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-border">
            {EVENTS.map((e, i) => (
              <motion.li
                key={e.t}
                initial={reduce ? false : { opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + i * 0.12, duration: 0.5 }}
                className="relative flex items-start gap-3 pl-0"
              >
                <span
                  className="relative z-10 mt-1 h-[15px] w-[15px] shrink-0 rounded-full border-2"
                  style={{ borderColor: e.color, background: "var(--bg)" }}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-text-tertiary">{e.t}</span>
                    <span className="text-[10px] uppercase tracking-wider" style={{ color: e.color }}>
                      {e.phase}
                    </span>
                  </div>
                  <p className="truncate text-[13px] text-text">{e.title}</p>
                </div>
              </motion.li>
            ))}
          </ol>

          {/* stat rail */}
          <div className="flex sm:flex-col gap-3 sm:w-36 sm:border-l sm:border-border sm:pl-4">
            {[
              { icon: AlertTriangle, label: "SEV-1", sub: "severity", color: "text-rose-400" },
              { icon: GitMerge, label: "7", sub: "action items", color: "text-violet-400" },
              { icon: CheckCircle2, label: "2h 41m", sub: "saved", color: "text-emerald-400" },
            ].map(({ icon: Icon, label, sub, color }, i) => (
              <motion.div
                key={sub}
                initial={reduce ? false : { opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1.05 + i * 0.1, type: "spring", stiffness: 260, damping: 20 }}
                className={cn(
                  "flex-1 rounded-xl border border-border bg-surface-2/70 px-3 py-2.5",
                )}
              >
                <Icon className={cn("h-3.5 w-3.5 mb-1", color)} />
                <div className="text-lg font-semibold tracking-tight leading-none">{label}</div>
                <div className="text-[10px] text-text-tertiary mt-0.5">{sub}</div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* citation footer */}
        <div className="flex items-center gap-2 border-t border-border px-5 py-3 text-[11px] text-text-tertiary">
          <span className="font-mono">root cause</span>
          <span className="cite" role="presentation">m34</span>
          <span className="cite" role="presentation">m31</span>
          <span className="truncate">PR #4821 set pool_size to 5 instead of 50…</span>
        </div>
      </div>
    </motion.div>
  );
}

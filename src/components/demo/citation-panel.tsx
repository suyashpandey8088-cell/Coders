"use client";

/**
 * Right-hand slide-over showing the source Slack message(s) for a citation.
 * Spring-based open/close, Esc to close, focus trapped lightly via autofocus.
 */

import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X, ShieldCheck, Bot, User } from "lucide-react";
import type { NormMessage } from "@/lib/types";
import { fullTime } from "@/lib/utils";

interface Props {
  open: boolean;
  message: NormMessage | null;
  onClose: () => void;
}

export function CitationPanel({ open, message, onClose }: Props) {
  const reduce = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && message && (
        <>
          {/* backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] no-print"
            onClick={onClose}
            aria-hidden
          />

          {/* panel */}
          <motion.aside
            role="dialog"
            aria-label="Citation source"
            initial={reduce ? { opacity: 0 } : { x: "100%" }}
            animate={reduce ? { opacity: 1 } : { x: 0 }}
            exit={reduce ? { opacity: 0 } : { x: "100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 34 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-border bg-bg-elevated shadow-[-24px_0_60px_rgba(0,0,0,0.4)] no-print"
          >
            {/* header */}
            <div className="flex items-center justify-between border-b border-border px-5 h-14 shrink-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[13px] text-accent-3">
                  {message.id}
                </span>
                <span className="text-[12px] text-text-tertiary">source message</span>
              </div>
              <button
                ref={closeRef}
                onClick={onClose}
                aria-label="Close citation panel"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-2 text-text-secondary hover:text-text transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* message */}
            <div className="flex-1 overflow-y-auto p-5">
              <div className="rounded-2xl border border-border bg-surface p-4">
                <div className="flex items-start gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[13px] font-semibold ${
                      message.bot
                        ? "bg-violet-500/15 text-violet-400 border border-violet-500/25"
                        : "bg-indigo-500/15 text-indigo-400 border border-indigo-500/25"
                    }`}
                    aria-hidden
                  >
                    {message.bot ? (
                      <Bot className="h-4 w-4" />
                    ) : (
                      <User className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[14px] font-medium tracking-tight">
                        {message.author}
                      </span>
                      {message.bot && (
                        <span className="rounded border border-border bg-surface-2 px-1.5 py-px font-mono text-[10px] text-text-tertiary">
                          APP
                        </span>
                      )}
                      <time className="font-mono text-[11px] text-text-tertiary">
                        {fullTime(message.ts)}
                      </time>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-text">
                      {message.text}
                    </p>
                  </div>
                </div>
              </div>

              {message.redacted && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] px-3.5 py-3 text-[12px] text-amber-300/90">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span>
                    This message contained sensitive values (emails, keys, or
                    tokens). They were redacted before the model saw it; the
                    original is shown here for your review.
                  </span>
                </div>
              )}

              <p className="mt-5 text-[11px] leading-relaxed text-text-tertiary">
                Every claim in the postmortem links back to a message like this
                one. Citations are enforced by the prompt: the model may not
                state facts it cannot cite.
              </p>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

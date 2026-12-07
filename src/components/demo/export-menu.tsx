"use client";

/**
 * Export actions: Copy MD, PDF (print), mocked Publish (Confluence/Notion),
 * mocked Create Jira tickets. The mocks show a success toast — clearly
 * labeled in the README as mocked.
 */

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Copy,
  Download,
  FileCode,
  Loader2,
  Share2,
  Ticket,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  onNotify: (title: string, description?: string) => void;
  actionCount: number;
}

type Busy = null | "confluence" | "notion" | "jira";

export function ExportMenu({ onNotify, actionCount }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<Busy>(null);

  const mock = async (kind: Exclude<Busy, null>, label: string) => {
    setBusy(kind);
    setOpen(false);
    // Simulated network call — clearly mocked in the README.
    await new Promise((r) => setTimeout(r, 900));
    setBusy(null);
    if (kind === "jira") {
      onNotify(`${label} — success`, `${actionCount} tickets created (mock)`);
    } else {
      onNotify(`${label} — success`, "Published successfully (mock)");
    }
  };

  const close = () => setOpen(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(close, 150)}
        aria-label="Export options"
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex h-8 items-center gap-1 rounded-lg border border-border bg-surface-2 px-2.5 text-[12px] font-medium text-text-secondary hover:text-text transition-colors"
      >
        {busy ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Share2 className="h-3.5 w-3.5" />
        )}
        <span className="hidden sm:inline">Export</span>
        <ChevronDown className="h-3 w-3 opacity-60" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            role="menu"
            aria-label="Export options"
            className="absolute right-0 top-10 z-50 w-64 overflow-hidden rounded-xl border border-border bg-bg-elevated shadow-[0_16px_48px_rgba(0,0,0,0.4)]"
          >
            <div className="px-3 py-2 border-b border-border">
              <p className="font-mono text-[10px] uppercase tracking-wider text-text-tertiary">
                Export postmortem
              </p>
            </div>

            <MenuItem
              icon={Copy}
              label="Copy as Markdown"
              hint="Clipboard"
              onSelect={() => {
                void navigator.clipboard
                  .writeText(document.querySelector("[aria-label='Postmortem document']")?.textContent ?? "")
                  .catch(() => {});
                close();
                onNotify("Copied", "Markdown copied to clipboard");
              }}
            />
            <MenuItem
              icon={Download}
              label="Download as PDF"
              hint="Print dialog"
              onSelect={() => {
                close();
                setTimeout(() => window.print(), 200);
              }}
            />

            <div className="my-1 border-t border-border" />

            <MenuItem
              icon={FileCode}
              label="Publish to Confluence"
              hint="mock"
              busy={busy === "confluence"}
              onSelect={() => void mock("confluence", "Published to Confluence")}
            />
            <MenuItem
              icon={FileCode}
              label="Publish to Notion"
              hint="mock"
              busy={busy === "notion"}
              onSelect={() => void mock("notion", "Published to Notion")}
            />
            <MenuItem
              icon={Ticket}
              label="Create Jira tickets"
              hint={`${actionCount} items · mock`}
              busy={busy === "jira"}
              onSelect={() => void mock("jira", "Jira")}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MenuItem({
  icon: Icon,
  label,
  hint,
  onSelect,
  busy,
}: {
  icon: typeof Copy;
  label: string;
  hint: string;
  onSelect: () => void;
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onSelect}
      disabled={busy}
      className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-[13px] text-text-secondary hover:bg-surface-2 hover:text-text transition-colors disabled:opacity-60"
    >
      {busy ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-accent-2" />
      ) : (
        <Icon className="h-3.5 w-3.5" />
      )}
      <span className="flex-1">{label}</span>
      <span
        className={cn(
          "font-mono text-[10px]",
          hint.includes("mock") ? "text-amber-400/80" : "text-text-tertiary",
        )}
      >
        {hint}
      </span>
    </button>
  );
}

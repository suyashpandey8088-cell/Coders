"use client";

/**
 * Command palette (K / ⌘K) — navigate sections and trigger export actions.
 *
 * State lives in an inner component that mounts with `open`, so query/active
 * reset naturally on each open (no setState-in-effect).
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Clock,
  Copy,
  Download,
  FileText,
  GitBranch,
  ListChecks,
  Search,
  Sun,
  Trash2,
  Zap,
} from "lucide-react";
import type { SectionId } from "./dashboard";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onClose: () => void;
  onGoto: (s: SectionId) => void;
  onCopy: () => void;
  onPdf: () => void;
  onReset: () => void;
  onToggleTheme: () => void;
}

interface Cmd {
  id: string;
  label: string;
  hint: string;
  icon: typeof Zap;
  run: () => void;
}

export function CommandPalette(props: Props) {
  return (
    <AnimatePresence>
      {props.open && <PaletteInner key="palette" {...props} />}
    </AnimatePresence>
  );
}

function PaletteInner({
  onClose,
  onGoto,
  onCopy,
  onPdf,
  onReset,
  onToggleTheme,
}: Props) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const commands: Cmd[] = useMemo(
    () => [
      { id: "o", label: "Go to Overview", hint: "section", icon: Activity, run: () => onGoto("overview") },
      { id: "t", label: "Go to Timeline", hint: "section", icon: Clock, run: () => onGoto("timeline") },
      { id: "r", label: "Go to Root Cause", hint: "section", icon: GitBranch, run: () => onGoto("rootcause") },
      { id: "a", label: "Go to Actions", hint: "section", icon: ListChecks, run: () => onGoto("actions") },
      { id: "d", label: "Go to Document", hint: "section", icon: FileText, run: () => onGoto("document") },
      { id: "cm", label: "Copy as Markdown", hint: "export", icon: Copy, run: onCopy },
      { id: "pdf", label: "Download as PDF", hint: "export", icon: Download, run: onPdf },
      { id: "th", label: "Toggle theme", hint: "appearance", icon: Sun, run: onToggleTheme },
      { id: "new", label: "New analysis", hint: "reset", icon: Trash2, run: onReset },
    ],
    [onGoto, onCopy, onPdf, onToggleTheme, onReset],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.hint.includes(q),
    );
  }, [commands, query]);

  const runActive = () => {
    const cmd = filtered[active];
    if (!cmd) return;
    onClose();
    setTimeout(cmd.run, 30);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      runActive();
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  // keep active item visible (ref reads are legal inside effects)
  useEffect(() => {
    const el = listRef.current?.children[active] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: -12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -12 }}
        transition={{ type: "spring", stiffness: 420, damping: 30 }}
        role="dialog"
        aria-label="Command palette"
        className="fixed left-1/2 top-[18%] z-[61] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 overflow-hidden rounded-2xl border border-border bg-bg-elevated shadow-[0_24px_80px_rgba(0,0,0,0.5)]"
      >
        {/* input */}
        <div className="flex items-center gap-2.5 border-b border-border px-4 h-12">
          <Search className="h-4 w-4 shrink-0 text-text-tertiary" />
          <input
            ref={inputRef}
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Type a command…"
            aria-label="Command search"
            className="h-full flex-1 bg-transparent text-[14px] text-text placeholder:text-text-tertiary focus:outline-none"
          />
          <kbd className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-text-tertiary">
            esc
          </kbd>
        </div>

        {/* results */}
        <div ref={listRef} className="max-h-72 overflow-y-auto p-1.5" role="listbox">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-[13px] text-text-tertiary">
              No commands match “{query}”
            </p>
          ) : (
            filtered.map((cmd, i) => (
              <button
                key={cmd.id}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => {
                  onClose();
                  setTimeout(cmd.run, 30);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[13px] transition-colors",
                  i === active ? "bg-surface-2 text-text" : "text-text-secondary",
                )}
              >
                <cmd.icon
                  className={cn("h-3.5 w-3.5", i === active ? "text-accent-2" : "text-text-tertiary")}
                />
                <span className="flex-1">{cmd.label}</span>
                <span className="font-mono text-[10px] text-text-tertiary">{cmd.hint}</span>
              </button>
            ))
          )}
        </div>

        {/* footer */}
        <div className="flex items-center gap-3 border-t border-border px-4 py-2 font-mono text-[10px] text-text-tertiary">
          <span>↑↓ navigate</span>
          <span>↵ run</span>
          <span className="ml-auto flex items-center gap-1">
            <Zap className="h-2.5 w-2.5" /> postmortem ai
          </span>
        </div>
      </motion.div>
    </>
  );
}

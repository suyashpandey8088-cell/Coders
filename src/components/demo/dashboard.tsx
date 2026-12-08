"use client";

/**
 * Dashboard — shell with left sidebar nav, sticky top bar (export actions),
 * section content, right citation slide-over, and the K command palette.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Clock,
  Command,
  Download,
  FileText,
  GitBranch,
  ListChecks,
  Moon,
  Sun,
  Upload,
  Zap,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import type { AnalysisResult, NormMessage } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/theme-provider";
import { CitationPanel } from "./citation-panel";
import { CommandPalette } from "./command-palette";
import { ExportMenu } from "./export-menu";
import { OverviewSection } from "./overview-section";
import { TimelineSection } from "./timeline-section";
import { RootCauseSection } from "./root-cause-section";
import { ActionsSection } from "./actions-section";
import { DocumentSection } from "./document-section";
import { TimeSavedPanel } from "./time-saved-panel";

export type SectionId = "overview" | "timeline" | "rootcause" | "actions" | "document";

const NAV: { id: SectionId; label: string; icon: typeof Activity }[] = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "timeline", label: "Timeline", icon: Clock },
  { id: "rootcause", label: "Root Cause", icon: GitBranch },
  { id: "actions", label: "Actions", icon: ListChecks },
  { id: "document", label: "Document", icon: FileText },
];

interface Props {
  result: AnalysisResult;
  messages: NormMessage[];
  onReset: () => void;
  onNotify: (title: string, description?: string) => void;
}

export function Dashboard({ result, messages, onReset, onNotify }: Props) {
  const reduce = useReducedMotion();
  const { theme, toggle } = useTheme();
  const [section, setSection] = useState<SectionId>("overview");
  const [citationId, setCitationId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [actionItems, setActionItems] = useState(result.actionItems);
  const [postmortemMd, setPostmortemMd] = useState(result.postmortem);

  const messageById = useMemo(
    () => new Map(messages.map((m) => [m.id, m])),
    [messages],
  );

  const openCitation = useCallback((id: string) => setCitationId(id), []);
  const citationMessage = citationId ? messageById.get(citationId) ?? null : null;

  // K / ⌘K opens the command palette (unless typing in a field).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;
      if ((e.key === "k" || e.key === "K") && !typing && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setPaletteOpen(true);
      }
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const goto = useCallback((id: SectionId) => {
    setSection(id);
    setPaletteOpen(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const copyMarkdown = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(postmortemMd);
      onNotify("Copied Markdown", "Postmortem copied to clipboard");
    } catch {
      onNotify("Copy failed", "Clipboard permission denied");
    }
  }, [postmortemMd, onNotify]);

  const downloadPdf = useCallback(() => {
    // Print-to-PDF: switch to document view first so the print dialog has content.
    setSection("document");
    setTimeout(() => window.print(), 350);
  }, []);

  return (
    <div className="min-h-screen bg-bg">
      {/* ============ STICKY TOP BAR ============ */}
      <header className="sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur-lg no-print">
        <div className="flex h-14 items-center gap-3 px-4 md:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-[13px] text-text-secondary hover:text-text transition-colors shrink-0"
            aria-label="Back to home"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg btn-gradient text-white">
              <Zap className="h-3.5 w-3.5" fill="currentColor" />
            </span>
            <span className="hidden sm:inline font-medium text-text">
              Postmortem<span className="text-gradient"> AI</span>
            </span>
          </Link>

          <span className="hidden md:block h-5 w-px bg-border" />

          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium tracking-tight">
              {result.summary.title}
            </p>
            <p className="truncate font-mono text-[11px] text-text-tertiary">
              {result.meta.messageCount} messages ·{" "}
              {result.meta.mode === "claude"
                ? result.meta.model ?? "claude"
                : result.meta.mode === "fallback"
                  ? "pre-generated result"
                  : "local heuristic"}
            </p>
          </div>

          {/* export actions */}
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={copyMarkdown}
              className="hidden sm:inline-flex"
              aria-label="Copy as Markdown"
            >
              Copy MD
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={downloadPdf}
              className="hidden sm:inline-flex"
              aria-label="Download as PDF"
            >
              <Download className="h-3.5 w-3.5" /> PDF
            </Button>
            <ExportMenu onNotify={onNotify} actionCount={actionItems.length} />

            <button
              onClick={toggle}
              aria-label="Toggle theme"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-2 text-text-secondary hover:text-text transition-colors"
            >
              {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            <button
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette (K)"
              className="hidden md:flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface-2 px-2.5 text-[11px] text-text-tertiary hover:text-text transition-colors"
            >
              <Command className="h-3 w-3" />
              <span className="font-mono">K</span>
            </button>

            <Button variant="secondary" size="sm" onClick={onReset} aria-label="New analysis">
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New</span>
            </Button>
          </div>
        </div>

        {/* mobile section tabs */}
        <nav
          className="flex md:hidden gap-1 overflow-x-auto border-t border-border px-3 py-2"
          aria-label="Sections (mobile)"
        >
          {NAV.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => goto(id)}
              className={cn(
                "whitespace-nowrap rounded-lg px-3 py-1.5 text-[12px] font-medium transition-colors",
                section === id
                  ? "bg-accent-2/15 text-accent-2 border border-accent-2/30"
                  : "text-text-secondary border border-transparent hover:bg-surface-2",
              )}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      <div className="flex">
        {/* ============ LEFT SIDEBAR ============ */}
        <aside className="sticky top-14 hidden md:flex h-[calc(100vh-3.5rem)] w-52 shrink-0 flex-col border-r border-border px-3 py-5 no-print">
          <nav className="flex flex-col gap-1" aria-label="Dashboard sections">
            {NAV.map(({ id, label, icon: Icon }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  onClick={() => goto(id)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all duration-200",
                    active
                      ? "bg-surface-2 text-text border border-border"
                      : "text-text-secondary hover:text-text hover:bg-surface/70 border border-transparent",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full"
                      style={{ background: "var(--accent-gradient)" }}
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 32 }}
                    />
                  )}
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active ? "text-accent-2" : "text-text-tertiary group-hover:text-text-secondary",
                    )}
                  />
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Time-saved mini card in sidebar footer */}
          <div className="mt-auto rounded-xl border border-border bg-surface p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] text-text-tertiary">
              <Clock className="h-3 w-3" />
              Time saved
            </div>
            <div className="mt-1.5 text-xl font-semibold tracking-tight font-mono text-gradient">
              2h 41m
            </div>
            <p className="mt-1 text-[10px] leading-snug text-text-tertiary">
              vs 3h manual baseline
            </p>
          </div>
        </aside>

        {/* ============ MAIN CONTENT ============ */}
        <main className="min-w-0 flex-1 px-4 md:px-8 py-6 md:py-8 pb-24">
          <motion.div
            key={section}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-4xl"
          >
            {section === "overview" && (
              <OverviewSection
                result={result}
                onCitation={openCitation}
                onGoto={goto}
              />
            )}
            {section === "overview" && (
              <div className="mt-6">
                <TimeSavedPanel result={result} />
              </div>
            )}
            {section === "timeline" && (
              <TimelineSection result={result} onCitation={openCitation} />
            )}
            {section === "rootcause" && (
              <RootCauseSection result={result} onCitation={openCitation} />
            )}
            {section === "actions" && (
              <ActionsSection
                items={actionItems}
                onChange={setActionItems}
                onCitation={openCitation}
                onNotify={onNotify}
              />
            )}
            {section === "document" && (
              <DocumentSection
                markdown={postmortemMd}
                onChange={setPostmortemMd}
                onCitation={openCitation}
                onCopy={copyMarkdown}
                onPdf={downloadPdf}
              />
            )}
          </motion.div>
        </main>
      </div>

      {/* ============ OVERLAYS ============ */}
      <CitationPanel
        open={Boolean(citationMessage)}
        message={citationMessage}
        onClose={() => setCitationId(null)}
      />
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onGoto={goto}
        onCopy={copyMarkdown}
        onPdf={downloadPdf}
        onReset={onReset}
        onToggleTheme={toggle}
      />
    </div>
  );
}

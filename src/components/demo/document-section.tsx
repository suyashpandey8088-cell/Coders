"use client";

/**
 * Document — editable postmortem in a standard template.
 * Renders Markdown → contentEditable HTML; citations are non-editable chips
 * that open the source panel. Edits serialize back to Markdown.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bold,
  Copy,
  Download,
  Heading2,
  Italic,
  List,
  Redo2,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { htmlToMd, mdToHtml } from "@/lib/citations";
import { cn } from "@/lib/utils";

interface Props {
  markdown: string;
  onChange: (md: string) => void;
  onCitation: (id: string) => void;
  onCopy: () => void;
  onPdf: () => void;
}

const TOOLBAR: { cmd: string; arg?: string; icon: typeof Bold; label: string }[] = [
  { cmd: "bold", icon: Bold, label: "Bold" },
  { cmd: "italic", icon: Italic, label: "Italic" },
  { cmd: "formatBlock", arg: "h2", icon: Heading2, label: "Heading" },
  { cmd: "insertUnorderedList", icon: List, label: "Bullet list" },
  { cmd: "undo", icon: Undo2, label: "Undo" },
  { cmd: "redo", icon: Redo2, label: "Redo" },
];

export function DocumentSection({
  markdown,
  onChange,
  onCitation,
  onCopy,
  onPdf,
}: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(true);
  const initialized = useRef(false);

  // Load markdown into the editor once.
  useEffect(() => {
    if (editorRef.current && !initialized.current) {
      editorRef.current.innerHTML = mdToHtml(markdown);
      initialized.current = true;
    }
  }, [markdown]);

  // Debounced serialize on input.
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => {
      if (!editorRef.current) return;
      onChange(htmlToMd(editorRef.current));
      setSaved(true);
    }, 600);
    return () => clearTimeout(t);
  }, [dirty, onChange]);

  const handleInput = useCallback(() => {
    setDirty(true);
    setSaved(false);
  }, []);

  // Citation chip clicks inside the editor (buttons inside contentEditable).
  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      const target = (e.target as HTMLElement).closest("[data-cite]") as HTMLElement | null;
      if (target?.dataset.cite) {
        e.preventDefault();
        onCitation(target.dataset.cite);
      }
    },
    [onCitation],
  );

  const exec = (cmd: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, arg);
    handleInput();
  };

  return (
    <section aria-labelledby="document-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-3">
            Document
          </p>
          <h1
            id="document-heading"
            className="mt-2 text-2xl md:text-3xl font-semibold tracking-[-0.025em]"
          >
            Postmortem draft
          </h1>
          <p className="mt-2 flex items-center gap-2 text-[13px] text-text-secondary">
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                saved ? "bg-emerald-400" : "bg-amber-400 animate-pulse",
              )}
              aria-hidden
            />
            {saved ? "All changes saved locally" : "Editing…"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={onCopy} aria-label="Copy as Markdown">
            <Copy className="h-3.5 w-3.5" /> Copy MD
          </Button>
          <Button variant="secondary" size="sm" onClick={onPdf} aria-label="Download as PDF">
            <Download className="h-3.5 w-3.5" /> PDF
          </Button>
        </div>
      </div>

      {/* toolbar */}
      <div
        className="mt-5 flex items-center gap-1 rounded-xl border border-border bg-surface-2 px-2 py-1.5"
        role="toolbar"
        aria-label="Formatting"
      >
        {TOOLBAR.map(({ cmd, arg, icon: Icon, label }) => (
          <button
            key={label}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec(cmd, arg)}
            aria-label={label}
            title={label}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:text-text hover:bg-surface-3 transition-colors"
          >
            <Icon className="h-3.5 w-3.5" />
          </button>
        ))}
        <span className="mx-1.5 h-5 w-px bg-border" aria-hidden />
        <span className="px-1.5 font-mono text-[10px] text-text-tertiary">
          citations are locked chips — click to open source
        </span>
      </div>

      {/* editor */}
      <article
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Postmortem document"
        onInput={handleInput}
        onClick={handleClick}
        className="prose-pm mt-4 min-h-[60vh] rounded-2xl border border-border bg-surface px-6 py-7 text-[14px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
        style={
          {
            "--pm-text": "var(--text)",
          } as React.CSSProperties
        }
      />

      {/* doc styles (scoped) */}
      <style jsx global>{`
        .prose-pm h1 {
          font-size: 1.4rem;
          font-weight: 650;
          letter-spacing: -0.02em;
          margin: 1.6rem 0 0.6rem;
        }
        .prose-pm h2 {
          font-size: 1.15rem;
          font-weight: 620;
          letter-spacing: -0.015em;
          margin: 1.75rem 0 0.6rem;
          padding-bottom: 0.4rem;
          border-bottom: 1px solid var(--border);
        }
        .prose-pm h3 {
          font-size: 1rem;
          font-weight: 600;
          margin: 1.3rem 0 0.4rem;
        }
        .prose-pm p {
          margin: 0.65rem 0;
          color: var(--text-secondary);
        }
        .prose-pm strong {
          color: var(--text);
          font-weight: 600;
        }
        .prose-pm em {
          font-style: italic;
        }
        .prose-pm code {
          font-family: var(--font-mono);
          font-size: 0.85em;
          background: var(--surface-2);
          border: 1px solid var(--border);
          border-radius: 5px;
          padding: 0.1em 0.35em;
          color: var(--accent-3);
        }
        .prose-pm ul {
          margin: 0.7rem 0;
          padding-left: 1.3rem;
          list-style: disc;
        }
        .prose-pm li {
          margin: 0.35rem 0;
          color: var(--text-secondary);
        }
        .prose-pm li::marker {
          color: var(--accent-2);
        }
        .prose-pm table {
          width: 100%;
          border-collapse: collapse;
          margin: 1rem 0;
          font-size: 0.85rem;
        }
        .prose-pm th {
          text-align: left;
          font-weight: 600;
          font-size: 0.72rem;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--text-tertiary);
          background: var(--surface-2);
          border: 1px solid var(--border);
          padding: 0.5rem 0.7rem;
        }
        .prose-pm td {
          border: 1px solid var(--border);
          padding: 0.5rem 0.7rem;
          color: var(--text-secondary);
          vertical-align: top;
        }
        .prose-pm .md-ordered {
          font-variant-numeric: tabular-nums;
        }
        .prose-pm:focus {
          outline: none;
        }
      `}</style>
    </section>
  );
}

"use client";

/**
 * Renders text with [mN] citation markers as interactive chips.
 * Used by every section so any claim can open the source panel.
 */

import { parseCitations } from "@/lib/citations";

interface Props {
  text: string;
  onCitation: (id: string) => void;
  className?: string;
}

export function CitationText({ text, onCitation, className }: Props) {
  const tokens = parseCitations(text);
  return (
    <span className={className}>
      {tokens.map((t, i) =>
        t.kind === "text" ? (
          <span key={i}>{t.value}</span>
        ) : (
          <button
            key={i}
            type="button"
            onClick={() => onCitation(t.value)}
            className="cite"
            aria-label={`Open source message ${t.value}`}
            title={`Open source message ${t.value}`}
          >
            {t.value}
          </button>
        ),
      )}
    </span>
  );
}

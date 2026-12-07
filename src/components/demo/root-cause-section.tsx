"use client";

/**
 * Root cause & contributing factors — each claim with a confidence badge
 * and citations. Unknowns listed explicitly.
 */

import { HelpCircle, GitCommitHorizontal, Target } from "lucide-react";
import type { AnalysisResult, Confidence } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CitationText } from "./citation-text";

interface Props {
  result: AnalysisResult;
  onCitation: (id: string) => void;
}

function confidenceBadge(c: Confidence) {
  switch (c) {
    case "High":
      return <Badge variant="green">High confidence</Badge>;
    case "Medium":
      return <Badge variant="amber">Medium confidence</Badge>;
    default:
      return <Badge variant="default">Low confidence</Badge>;
  }
}

export function RootCauseSection({ result, onCitation }: Props) {
  const { rootCause } = result;

  return (
    <section aria-labelledby="rootcause-heading">
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-3">
        Root cause
      </p>
      <h1
        id="rootcause-heading"
        className="mt-2 text-2xl md:text-3xl font-semibold tracking-[-0.025em]"
      >
        What went wrong
      </h1>

      {/* statement */}
      <Card className="mt-6 relative overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-px"
          style={{ background: "var(--accent-gradient)" }}
        />
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 text-accent-2" />
            Root cause statement
          </CardTitle>
          {confidenceBadge(rootCause.confidence)}
        </CardHeader>
        <CardContent className="pt-3">
          <p className="text-[15px] leading-relaxed">
            <CitationText text={rootCause.statement} onCitation={onCitation} />
          </p>
        </CardContent>
      </Card>

      {/* contributing factors */}
      <h2 className="mt-8 flex items-center gap-2 text-[15px] font-medium tracking-tight">
        <GitCommitHorizontal className="h-4 w-4 text-violet-400" />
        Contributing factors
        <span className="font-mono text-[11px] text-text-tertiary">
          {rootCause.factors.length}
        </span>
      </h2>

      {rootCause.factors.length === 0 ? (
        <div className="mt-3 rounded-2xl border border-dashed border-border-strong p-8 text-center text-[13px] text-text-tertiary">
          No contributing factors extracted.
        </div>
      ) : (
        <div className="mt-3 grid gap-3">
          {rootCause.factors.map((f, i) => (
            <Card key={i} className="card-lift">
              <CardContent className="p-4 md:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="mt-0.5 font-mono text-[11px] text-text-tertiary">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[14px] font-medium tracking-tight">{f.title}</h3>
                      <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">
                        <CitationText text={f.description} onCitation={onCitation} />
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0">{confidenceBadge(f.confidence)}</div>
                </div>
                {f.messageIds.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 pl-6">
                    {f.messageIds.map((id) => (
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
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* unknowns */}
      {rootCause.unknowns.length > 0 && (
        <div className="mt-8 rounded-2xl border border-border bg-surface-2/60 p-5">
          <h2 className="flex items-center gap-2 text-[14px] font-medium tracking-tight">
            <HelpCircle className="h-4 w-4 text-cyan-400" />
            What the channel never established
          </h2>
          <ul className="mt-3 space-y-2.5">
            {rootCause.unknowns.map((u, i) => (
              <li key={i} className="flex gap-2.5 text-[13px] leading-relaxed text-text-secondary">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cyan-400/70" aria-hidden />
                <CitationText text={u} onCitation={onCitation} />
              </li>
            ))}
          </ul>
          <p className="mt-4 font-mono text-[10px] uppercase tracking-wider text-text-tertiary">
            Stated as unknown rather than guessed — per the citation contract
          </p>
        </div>
      )}
    </section>
  );
}

"use client";

/**
 * Overview — incident summary card + at-a-glance stats.
 */

import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Layers,
  Radar,
  ShieldAlert,
  Timer,
} from "lucide-react";
import type { AnalysisResult } from "@/lib/types";
import { Badge, severityVariant } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fullTime, hhmm } from "@/lib/utils";
import { CitationText } from "./citation-text";
import type { SectionId } from "./dashboard";

interface Props {
  result: AnalysisResult;
  onCitation: (id: string) => void;
  onGoto: (s: SectionId) => void;
}

export function OverviewSection({ result, onCitation, onGoto }: Props) {
  const { summary } = result;
  const detection = hhmm(summary.detectionTime);
  const resolution = hhmm(summary.resolutionTime);

  const stats = [
    {
      icon: ShieldAlert,
      label: "Severity",
      value: summary.severity || "—",
      mono: true,
      accent: /sev[- ]?1/i.test(summary.severity) ? "text-rose-400" : "text-amber-400",
    },
    {
      icon: Timer,
      label: "Duration",
      value: `${summary.durationMinutes}m`,
      mono: true,
      accent: "text-accent-2",
    },
    {
      icon: Radar,
      label: "Detected",
      value: detection,
      sub: fullTime(summary.detectionTime),
      mono: true,
      accent: "text-cyan-400",
    },
    {
      icon: Clock,
      label: "Resolved",
      value: resolution,
      sub: fullTime(summary.resolutionTime),
      mono: true,
      accent: "text-emerald-400",
    },
  ];

  return (
    <section aria-labelledby="overview-heading">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-3">
            Overview
          </p>
          <h1
            id="overview-heading"
            className="mt-2 text-2xl md:text-3xl font-semibold tracking-[-0.025em] leading-snug"
          >
            {summary.title}
          </h1>
        </div>
        <Badge variant={severityVariant(summary.severity)} className="mt-1 shrink-0 font-mono">
          {summary.severity}
        </Badge>
      </div>

      {/* stat grid */}
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s) => (
          <Card key={s.label} className="card-lift">
            <CardContent className="p-4">
              <div className="flex items-center gap-1.5 text-[11px] text-text-tertiary">
                <s.icon className={`h-3.5 w-3.5 ${s.accent}`} />
                {s.label}
              </div>
              <div className={`mt-2 text-xl font-semibold tracking-tight font-mono ${s.accent}`}>
                {s.value}
              </div>
              {s.sub && (
                <div className="mt-0.5 font-mono text-[10px] text-text-tertiary truncate">
                  {s.sub}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* impact + services */}
      <div className="mt-4 grid gap-4 md:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              Impact
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            <p className="text-[14px] leading-relaxed text-text-secondary">
              <CitationText text={summary.impact || "No impact statement extracted."} onCitation={onCitation} />
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-violet-400" />
              Services affected
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3">
            {summary.services.length ? (
              <div className="flex flex-wrap gap-1.5">
                {summary.services.map((s) => (
                  <span
                    key={s}
                    className="rounded-lg border border-border bg-surface-2 px-2.5 py-1 font-mono text-[12px] text-text-secondary"
                  >
                    {s}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-text-tertiary">Not stated in channel.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* jump links */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { id: "timeline" as SectionId, label: "Interactive timeline", n: `${result.timeline.length} events` },
          { id: "rootcause" as SectionId, label: "Root cause & factors", n: `${result.rootCause.factors.length} factors` },
          { id: "actions" as SectionId, label: "Action items", n: `${result.actionItems.length} items` },
        ].map((j) => (
          <button
            key={j.id}
            onClick={() => onGoto(j.id)}
            className="card-lift group flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-left"
          >
            <div>
              <p className="text-[13px] font-medium">{j.label}</p>
              <p className="font-mono text-[11px] text-text-tertiary">{j.n}</p>
            </div>
            <ArrowRight className="h-4 w-4 text-text-tertiary transition-transform group-hover:translate-x-0.5 group-hover:text-accent-2" />
          </button>
        ))}
      </div>

      {/* mode note */}
      {result.meta.note && (
        <p className="mt-5 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-4 py-3 font-mono text-[11px] text-amber-300/90">
          {result.meta.note}
        </p>
      )}
    </section>
  );
}

"use client";

/**
 * Time Saved — baseline vs actual, projection sliders, count-up numbers,
 * and a Recharts comparison bar.
 */

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Clock, DollarSign, TrendingUp } from "lucide-react";
import type { AnalysisResult } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { formatDuration, money } from "@/lib/utils";

/** Animated count-up respecting prefers-reduced-motion. */
function useCountUp(target: number, durationMs = 900) {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    // Reduced motion: render the target directly (no state writes needed).
    if (reduce) return;
    const from = fromRef.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(from + (target - from) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs, reduce]);

  return reduce ? target : value;
}

function CountUp({
  value,
  format,
  className,
}: {
  value: number;
  format: (n: number) => string;
  className?: string;
}) {
  const v = useCountUp(value);
  return <span className={className}>{format(v)}</span>;
}

interface Props {
  result: AnalysisResult;
}

export function TimeSavedPanel({ result }: Props) {
  // Baseline editable (minutes), default 3h = 180.
  const [baselineMin, setBaselineMin] = useState(180);
  const [reviewMin, setReviewMin] = useState(25);
  const [incidentsPerQ, setIncidentsPerQ] = useState(4);
  const [hourlyCost, setHourlyCost] = useState(85);

  const agentSec = result.meta.durationSec;
  const agentMin = agentSec / 60;
  const savedMin = Math.max(0, baselineMin - reviewMin - agentMin);
  const savedPerQHours = (savedMin * incidentsPerQ) / 60;
  const savedPerQDollars = savedPerQHours * hourlyCost;

  const chartData = [
    { name: "Manual", minutes: baselineMin, fill: "var(--surface-3)" },
    { name: "With AI", minutes: agentMin + reviewMin, fill: "url(#aiGrad)" },
  ];

  return (
    <Card id="time-saved" className="relative overflow-hidden">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px"
        style={{ background: "var(--accent-gradient)" }}
      />
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-1.5 !text-text">
          <Clock className="h-3.5 w-3.5 text-accent-2" />
          Time saved
        </CardTitle>
        <span className="font-mono text-[10px] uppercase tracking-wider text-text-tertiary">
          this incident
        </span>
      </CardHeader>

      <CardContent className="pt-4">
        {/* headline numbers */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl border border-border bg-surface-2/70 p-3.5">
            <label htmlFor="baseline" className="text-[10px] uppercase tracking-wider text-text-tertiary">
              Manual baseline
            </label>
            <div className="mt-1.5 flex items-baseline gap-1">
              <CountUp
                value={baselineMin}
                format={(n) => formatDuration(n)}
                className="text-xl font-semibold font-mono tracking-tight text-text-secondary"
              />
            </div>
            <Input
              id="baseline"
              type="number"
              min={5}
              max={600}
              step={5}
              value={baselineMin}
              onChange={(e) => setBaselineMin(Math.max(5, Number(e.target.value) || 5))}
              className="mt-2 h-7 text-[12px]"
              aria-label="Baseline manual minutes"
            />
          </div>

          <div className="rounded-xl border border-border bg-surface-2/70 p-3.5">
            <div className="text-[10px] uppercase tracking-wider text-text-tertiary">
              Agent time
            </div>
            <div className="mt-1.5 text-xl font-semibold font-mono tracking-tight text-violet-400">
              <CountUp
                value={agentSec}
                format={(n) =>
                  n < 60
                    ? `${n.toFixed(0)}s`
                    : `${Math.floor(n / 60)}m ${Math.round(n % 60)}s`
                }
              />
            </div>
            <p className="mt-2 font-mono text-[10px] text-text-tertiary">measured live</p>
          </div>

          <div className="rounded-xl border border-border bg-surface-2/70 p-3.5">
            <label htmlFor="review" className="text-[10px] uppercase tracking-wider text-text-tertiary">
              Human review
            </label>
            <div className="mt-1.5 text-xl font-semibold font-mono tracking-tight text-cyan-400">
              <CountUp value={reviewMin} format={(n) => `${n.toFixed(0)}m`} />
            </div>
            <Input
              id="review"
              type="number"
              min={0}
              max={240}
              step={5}
              value={reviewMin}
              onChange={(e) => setReviewMin(Math.max(0, Number(e.target.value) || 0))}
              className="mt-2 h-7 text-[12px]"
              aria-label="Human review minutes"
            />
          </div>

          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] p-3.5">
            <div className="text-[10px] uppercase tracking-wider text-emerald-400/80">
              Time saved
            </div>
            <div className="mt-1.5 text-xl font-semibold font-mono tracking-tight text-gradient">
              <CountUp value={savedMin} format={(n) => formatDuration(n)} />
            </div>
            <p className="mt-2 font-mono text-[10px] text-emerald-400/70">
              {((savedMin / baselineMin) * 100).toFixed(0)}% of baseline
            </p>
          </div>
        </div>

        {/* chart + projection */}
        <div className="mt-5 grid gap-5 md:grid-cols-[1fr_1.2fr]">
          {/* Recharts comparison */}
          <div className="rounded-xl border border-border bg-surface-2/50 p-4">
            <p className="text-[11px] uppercase tracking-wider text-text-tertiary">
              Minutes per incident
            </p>
            <div className="mt-3 h-32" role="img" aria-label={`Bar chart: manual ${Math.round(baselineMin)} minutes vs with AI ${Math.round(agentMin + reviewMin)} minutes`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 0, right: 0, bottom: 0, left: -28 }} barSize={44}>
                  <defs>
                    <linearGradient id="aiGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" />
                      <stop offset="100%" stopColor="#6366f1" />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "var(--text-tertiary)" }}
                    axisLine={{ stroke: "var(--border)" }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "var(--text-tertiary)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(255,255,255,0.04)" }}
                    contentStyle={{
                      background: "var(--surface)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                      fontSize: 12,
                      color: "var(--text)",
                    }}
                    formatter={(v) => [`${Math.round(Number(v ?? 0))} min`, ""]}
                  />
                  <Bar dataKey="minutes" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* projection */}
          <div className="rounded-xl border border-border bg-surface-2/50 p-4">
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-text-tertiary">
              <TrendingUp className="h-3.5 w-3.5 text-accent-2" />
              Quarterly projection
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between text-[12px]">
                  <label htmlFor="incidents" className="text-text-secondary">
                    Incidents per quarter
                  </label>
                  <span className="font-mono font-medium text-text">{incidentsPerQ}</span>
                </div>
                <Slider
                  id="incidents"
                  min={1}
                  max={20}
                  step={1}
                  value={[incidentsPerQ]}
                  onValueChange={([v]) => setIncidentsPerQ(v)}
                  aria-label="Incidents per quarter"
                  className="mt-2.5"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[12px]">
                  <label htmlFor="cost" className="text-text-secondary flex items-center gap-1">
                    <DollarSign className="h-3 w-3" /> Engineer hourly cost
                  </label>
                  <span className="font-mono font-medium text-text">${hourlyCost}</span>
                </div>
                <Slider
                  id="cost"
                  min={40}
                  max={250}
                  step={5}
                  value={[hourlyCost]}
                  onValueChange={([v]) => setHourlyCost(v)}
                  aria-label="Engineer hourly cost"
                  className="mt-2.5"
                />
              </div>
            </div>

            {/* projection result */}
            <div className="mt-5 rounded-xl border border-border bg-surface px-4 py-3.5">
              <p className="text-[12px] leading-relaxed text-text-secondary">
                At{" "}
                <span className="font-mono font-medium text-text">
                  {incidentsPerQ} incident{incidentsPerQ === 1 ? "" : "s"}/quarter
                </span>{" "}
                ={" "}
                <span className="font-mono font-medium text-gradient text-[15px]">
                  <CountUp value={savedPerQHours} format={(n) => `${n.toFixed(1)} hours`} />
                </span>{" "}
                and{" "}
                <span className="font-mono font-medium text-gradient text-[15px]">
                  <CountUp value={savedPerQDollars} format={(n) => money(n)} />
                </span>{" "}
                saved
              </p>
              <p className="mt-1.5 font-mono text-[10px] text-text-tertiary">
                baseline {formatDuration(baselineMin)} · review {reviewMin}m · agent{" "}
                {agentSec < 60 ? `${agentSec.toFixed(0)}s` : `${(agentSec / 60).toFixed(1)}m`}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

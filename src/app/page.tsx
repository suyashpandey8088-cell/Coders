import Link from "next/link";
import {
  ArrowRight,
  GitBranch,
  Timer,
  FileText,
  Sparkles,
  Quote,
} from "lucide-react";
import { LandingNav } from "@/components/landing-nav";
import { HeroPreview } from "@/components/hero-preview";
import { Button } from "@/components/ui/button";

const FEATURES = [
  {
    icon: GitBranch,
    title: "Every claim, cited",
    body: "Each sentence in the postmortem links back to the exact Slack message that supports it. Hover a citation to see the source.",
    accent: "text-cyan-400",
  },
  {
    icon: Sparkles,
    title: "Multi-step agent",
    body: "Not one giant prompt. The agent builds the timeline, infers root cause, extracts action items, then drafts — each step streamed live.",
    accent: "text-violet-400",
  },
  {
    icon: Timer,
    title: "Time you can prove",
    body: "Baseline versus actual, with a quarterly projection. Watch the numbers count up as the agent works.",
    accent: "text-emerald-400",
  },
  {
    icon: FileText,
    title: "Export anywhere",
    body: "Copy as Markdown, download a PDF, publish to Confluence or Notion, and file Jira tickets — one click each.",
    accent: "text-amber-400",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Load the channel",
    body: "Drop a Slack-style JSON export — or load the bundled sample incident (163 messages, a bad config deploy, 47 minutes of 502s).",
  },
  {
    n: "02",
    title: "Watch the agent work",
    body: "Five steps stream in sequence: reading messages, building the timeline, finding root cause, extracting actions, drafting the doc.",
  },
  {
    n: "03",
    title: "Review, edit, ship",
    body: "Interactive timeline, confidence-scored root cause, editable action items, rich-text postmortem — then export in one click.",
  },
];

export default function LandingPage() {
  return (
    <>
      <LandingNav />

      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden bg-noise pt-32 pb-20 md:pt-40 md:pb-28">
        {/* aurora + grid */}
        <div aria-hidden className="aurora absolute inset-0 -z-10" />
        <div aria-hidden className="bg-grid absolute inset-0 -z-10" />

        <div className="mx-auto max-w-6xl px-5">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-3.5 py-1.5 text-[12px] text-text-secondary backdrop-blur">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              From incident channel to postmortem in under a minute
            </div>

            <h1 className="mt-6 text-4xl md:text-6xl font-semibold tracking-[-0.035em] leading-[1.05]">
              The postmortem writes
              <br />
              itself.{" "}
              <span className="font-display italic font-normal text-gradient">
                With receipts.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-[15px] md:text-base leading-relaxed text-text-secondary">
              Postmortem AI turns a messy incident Slack channel into a clean,
              accurate, <em className="text-text not-italic font-medium">cited</em>{" "}
              postmortem — timeline, root cause, action items — and shows exactly
              how much engineering time it saved.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button asChild size="lg" className="group w-full sm:w-auto">
                <Link href="/demo">
                  Try the demo
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
              <Button asChild variant="secondary" size="lg" className="w-full sm:w-auto">
                <Link href="#how">See how it works</Link>
              </Button>
            </div>

            <p className="mt-4 font-mono text-[11px] text-text-tertiary">
              no signup · sample incident included · BYO Anthropic key optional
            </p>
          </div>

          {/* floating product preview */}
          <div className="mt-14 md:mt-20">
            <HeroPreview />
          </div>
        </div>
      </section>

      {/* ================= SOCIAL PROOF STRIP ================= */}
      <section className="border-y border-border bg-bg-elevated/60">
        <div className="mx-auto max-w-6xl px-5 py-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { v: "47m", l: "sample incident duration" },
            { v: "163", l: "messages analyzed" },
            { v: "100%", l: "claims with citations" },
            { v: "<60s", l: "agent runtime" },
          ].map((s) => (
            <div key={s.l}>
              <div className="text-2xl md:text-3xl font-semibold tracking-tight text-gradient">
                {s.v}
              </div>
              <div className="mt-1 text-[12px] text-text-tertiary">{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ================= FEATURES ================= */}
      <section id="features" className="py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-3">
              Features
            </p>
            <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-[-0.03em]">
              Built for the hour after the incident
            </h2>
            <p className="mt-3 text-text-secondary leading-relaxed">
              Everything you need to turn a channel full of panic into a document
              your team actually trusts.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="card-lift rounded-2xl border border-border bg-surface p-5"
              >
                <f.icon className={`h-5 w-5 ${f.accent}`} />
                <h3 className="mt-4 text-[15px] font-medium tracking-tight">{f.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-text-secondary">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= HOW IT WORKS ================= */}
      <section id="how" className="py-20 md:py-28 border-t border-border bg-bg-elevated/40">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-3">
              How it works
            </p>
            <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-[-0.03em]">
              Three steps. One document.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="relative rounded-2xl border border-border bg-surface p-6">
                <span className="font-mono text-xs text-accent-3">{s.n}</span>
                <h3 className="mt-3 text-base font-medium tracking-tight">{s.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-text-secondary">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= TIME SAVED ================= */}
      <section id="time-saved" className="py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-5">
          <div className="rounded-3xl border border-border bg-surface p-8 md:p-12 relative overflow-hidden">
            <div
              aria-hidden
              className="aurora absolute inset-0 opacity-40 pointer-events-none"
            />
            <div className="relative grid gap-10 md:grid-cols-2 items-center">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-3">
                  Time saved
                </p>
                <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-[-0.03em]">
                  3 hours of manual work,
                  <br />
                  <span className="text-gradient">down to minutes.</span>
                </h2>
                <p className="mt-4 text-text-secondary leading-relaxed max-w-md">
                  The dashboard tracks baseline manual effort against actual agent
                  and review time — then projects the savings across your incident
                  volume with adjustable sliders.
                </p>
                <Button asChild className="mt-6">
                  <Link href="/demo">
                    See it on the sample incident
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {[
                  { l: "Manual baseline", v: "3h 00m", c: "text-text-secondary" },
                  { l: "Agent time", v: "0m 47s", c: "text-violet-400" },
                  { l: "Human review", v: "0m 25s", c: "text-cyan-400" },
                  { l: "Time saved", v: "2h 34m", c: "text-emerald-400" },
                ].map((x) => (
                  <div
                    key={x.l}
                    className="rounded-2xl border border-border bg-surface-2/80 backdrop-blur p-5"
                  >
                    <div className={`text-2xl font-semibold tracking-tight font-mono ${x.c}`}>
                      {x.v}
                    </div>
                    <div className="mt-1 text-[11px] text-text-tertiary">{x.l}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= TESTIMONIAL ================= */}
      <section className="py-16 md:py-24 border-t border-border">
        <div className="mx-auto max-w-3xl px-5 text-center">
          <Quote className="mx-auto h-6 w-6 text-accent-2 opacity-60" />
          <blockquote className="mt-5 font-display text-xl md:text-2xl leading-relaxed italic">
            “We used to lose a full afternoon per SEV writing the doc. Now the
            draft is waiting before the retro starts — and every line has a
            receipt.”
          </blockquote>
          <p className="mt-4 text-[13px] text-text-tertiary">
            — Staff SRE, sample incident participant
          </p>
        </div>
      </section>

      {/* ================= CTA ================= */}
      <section className="pb-24">
        <div className="mx-auto max-w-6xl px-5">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-bg-elevated px-8 py-14 text-center bg-noise">
            <div aria-hidden className="aurora absolute inset-0 opacity-50" />
            <div className="relative">
              <h2 className="text-3xl md:text-4xl font-semibold tracking-[-0.03em]">
                Ready to close the incident?
              </h2>
              <p className="mx-auto mt-3 max-w-md text-text-secondary">
                Load the sample incident or upload your own export. No account,
                no setup.
              </p>
              <Button asChild size="lg" className="mt-7 group">
                <Link href="/demo">
                  Try the demo
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="border-t border-border py-8 no-print">
        <div className="mx-auto max-w-6xl px-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-text-tertiary">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded btn-gradient text-white">
              <Sparkles className="h-2.5 w-2.5" />
            </span>
            Postmortem AI — demo application
          </div>
          <div className="flex items-center gap-5">
            <Link href="/demo" className="hover:text-text transition-colors">Demo</Link>
            <a href="https://github.com/suyashpandey8088-cell/Coders" className="hover:text-text transition-colors" target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>
      </footer>
    </>
  );
}

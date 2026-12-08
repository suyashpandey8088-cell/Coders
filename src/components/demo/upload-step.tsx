"use client";

/**
 * Stage 1 — upload / load sample.
 * Drop a Slack-style JSON export or load the bundled sample incident.
 */

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  FileJson,
  Loader2,
  ShieldCheck,
  Sparkles,
  Upload,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  onLoadSample: () => void;
  onUpload: (payload: unknown) => void;
  error: string | null;
}

export function UploadStep({ onLoadSample, onUpload, error }: Props) {
  const reduce = useReducedMotion();
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setLocalError(null);
      setLoading(true);
      setFileName(file.name);
      try {
        const text = await file.text();
        const payload = JSON.parse(text);
        onUpload(payload);
      } catch {
        setLoading(false);
        setFileName(null);
        setLocalError(
          "That file isn't valid JSON. Export your channel as a .json file and retry.",
        );
      }
    },
    [onUpload],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file) void handleFile(file);
    },
    [handleFile],
  );

  return (
    <div className="relative min-h-screen flex flex-col bg-noise">
      <div aria-hidden className="aurora absolute inset-0 -z-10 opacity-70" />

      {/* top bar */}
      <header className="flex items-center justify-between px-6 py-4 max-w-5xl w-full mx-auto">
        <Link
          href="/"
          className="flex items-center gap-2 text-[13px] text-text-secondary hover:text-text transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Home
        </Link>
        <div className="flex items-center gap-2 text-[13px] font-medium">
          <span className="flex h-6 w-6 items-center justify-center rounded-md btn-gradient text-white">
            <Zap className="h-3 w-3" fill="currentColor" />
          </span>
          Postmortem<span className="text-gradient"> AI</span>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-5 pb-16">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-xl"
        >
          <div className="text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent-3">
              Step 1 of 3
            </p>
            <h1 className="mt-3 text-3xl md:text-4xl font-semibold tracking-[-0.03em]">
              Load the incident channel
            </h1>
            <p className="mt-3 text-[14px] text-text-secondary leading-relaxed">
              Upload a Slack-style JSON export, or start with the bundled
              sample: a bad config deploy, 163 messages, 47 minutes of 502s.
            </p>
          </div>

          {/* dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn(
              "mt-8 rounded-2xl border border-dashed p-8 text-center transition-all duration-200",
              dragging
                ? "border-accent-2 bg-accent-2/5 scale-[1.01]"
                : "border-border-strong bg-surface/70 backdrop-blur",
            )}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".json,application/json"
              className="sr-only"
              aria-label="Upload Slack export JSON"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
              }}
            />

            {loading ? (
              <div className="flex flex-col items-center gap-3 py-4">
                <Loader2 className="h-6 w-6 animate-spin text-accent-2" />
                <p className="text-[13px] text-text-secondary font-mono">{fileName}</p>
              </div>
            ) : (
              <>
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-surface-2 border border-border">
                  <Upload className="h-5 w-5 text-text-secondary" />
                </div>
                <p className="mt-4 text-sm text-text-secondary">
                  Drag & drop your{" "}
                  <span className="font-mono text-[13px] text-text">.json</span>{" "}
                  export here
                </p>
                <button
                  onClick={() => inputRef.current?.click()}
                  className="mt-2 text-[13px] text-accent-2 hover:underline underline-offset-4"
                >
                  or browse files
                </button>
              </>
            )}
          </div>

          {(error || localError) && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-[13px] text-rose-400"
            >
              {localError ?? error}
            </div>
          )}

          <div className="my-6 flex items-center gap-4" aria-hidden>
            <span className="h-px flex-1 bg-border" />
            <span className="font-mono text-[11px] text-text-tertiary">or</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <Button
            onClick={onLoadSample}
            size="lg"
            className="w-full group"
            aria-label="Load the sample incident"
          >
            <Sparkles className="h-4 w-4" />
            Load sample incident
            <span className="ml-auto font-mono text-[11px] opacity-80">
              163 msgs · SEV-1
            </span>
          </Button>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-text-tertiary">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Sensitive data redacted before analysis
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileJson className="h-3.5 w-3.5" />
              Slack export format
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

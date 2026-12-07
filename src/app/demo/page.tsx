"use client";

/**
 * /demo — orchestrates the three stages:
 *   upload → analyzing (SSE) → dashboard
 *
 * The dashboard session persists in localStorage (see lib/session.ts) and is
 * read through useSyncExternalStore — a refresh resumes on the dashboard
 * without any setState-in-effect.
 */

import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Toaster, toast } from "sonner";
import { UploadStep } from "@/components/demo/upload-step";
import { AnalysisStep, type StepState } from "@/components/demo/analysis-step";
import { Dashboard } from "@/components/demo/dashboard";
import { normalize } from "@/lib/normalize";
import {
  clearSession,
  parseSession,
  readSessionRaw,
  subscribeSession,
  writeSession,
} from "@/lib/session";
import type { AnalysisResult, StepId } from "@/lib/types";
import sampleExport from "../../../data/sample-incident.json";

const INITIAL_STEP_STATE: Record<StepId, StepState> = {
  read: "pending",
  timeline: "pending",
  rootcause: "pending",
  actions: "pending",
  draft: "pending",
};

type Phase = "idle" | "analyzing";

export default function DemoPage() {
  // Durable session (localStorage) — restores the dashboard on refresh.
  const sessionRaw = useSyncExternalStore(subscribeSession, readSessionRaw, () => null);
  const session = useMemo(() => parseSession(sessionRaw), [sessionRaw]);

  // Ephemeral analysis state.
  const [phase, setPhase] = useState<Phase>("idle");
  const [steps, setSteps] = useState(INITIAL_STEP_STATE);
  const [stepDetails, setStepDetails] = useState<Partial<Record<StepId, string>>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const messages = useMemo(
    () => (session ? normalize(session.payload).messages : []),
    [session],
  );

  const stage: "upload" | "analyzing" | "dashboard" =
    phase === "analyzing" ? "analyzing" : session ? "dashboard" : "upload";

  const runAnalysis = useCallback(async (payload: unknown, isSample: boolean) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setNotice(null);
    setSteps(INITIAL_STEP_STATE);
    setStepDetails({});
    setPhase("analyzing");

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payload, isSample }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const text = await res.text().catch(() => "");
        throw new Error(text || `Request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finalResult: AnalysisResult | null = null;

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let sep: number;
        while ((sep = buffer.indexOf("\n\n")) !== -1) {
          const chunk = buffer.slice(0, sep);
          buffer = buffer.slice(sep + 2);
          for (const line of chunk.split("\n")) {
            if (!line.startsWith("data: ")) continue;
            const event = JSON.parse(line.slice(6)) as StreamPayload;
            const handled = handleEvent(event);
            if (handled?.result) finalResult = handled.result;
          }
        }
      }

      // Persist + swap after a beat so the last check animation lands.
      if (finalResult) {
        writeSession({ payload, isSample, result: finalResult });
        setTimeout(() => setPhase("idle"), 650);
      } else {
        throw new Error("Stream ended without a result");
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Analysis failed");
      setPhase("idle");
      toast.error("Analysis failed", {
        description: err instanceof Error ? err.message : undefined,
      });
    }

    function handleEvent(event: StreamPayload): { result?: AnalysisResult } | void {
      switch (event.type) {
        case "step": {
          if (!event.id || !event.status) break;
          setSteps((s) => ({
            ...s,
            [event.id!]: event.status === "start" ? "active" : "done",
          }));
          if (event.detail) {
            setStepDetails((d) => ({ ...d, [event.id!]: event.detail }));
          }
          break;
        }
        case "notice": {
          if (event.message) setNotice(event.message);
          break;
        }
        case "error": {
          setError(event.message ?? "Analysis failed");
          setPhase("idle");
          toast.error("Analysis failed", { description: event.message });
          break;
        }
        case "result": {
          return { result: event.result };
        }
      }
    }
  }, []);

  const loadSample = useCallback(() => {
    void runAnalysis(sampleExport, true);
  }, [runAnalysis]);

  const handleUpload = useCallback(
    (payload: unknown) => {
      void runAnalysis(payload, false);
    },
    [runAnalysis],
  );

  const reset = useCallback(() => {
    abortRef.current?.abort();
    clearSession();
    setSteps(INITIAL_STEP_STATE);
    setStepDetails({});
    setNotice(null);
    setError(null);
    setPhase("idle");
  }, []);

  return (
    <main className="min-h-screen bg-bg">
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "var(--surface)",
            border: "1px solid var(--border)",
            color: "var(--text)",
          },
        }}
      />

      {stage === "upload" && (
        <UploadStep onLoadSample={loadSample} onUpload={handleUpload} error={error} />
      )}

      {stage === "analyzing" && (
        <AnalysisStep steps={steps} details={stepDetails} notice={notice} />
      )}

      {stage === "dashboard" && session && (
        <Dashboard
          result={session.result}
          messages={messages}
          onReset={reset}
          onNotify={(t, d) => (d ? toast(t, { description: d }) : toast(t))}
        />
      )}
    </main>
  );
}

interface StreamPayload {
  type: string;
  id?: StepId;
  status?: "start" | "done";
  detail?: string;
  message?: string;
  result?: AnalysisResult;
}

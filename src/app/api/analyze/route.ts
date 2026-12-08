/**
 * POST /api/analyze — streams analysis progress over SSE.
 *
 * Body: { payload: <raw export JSON>, isSample: boolean }
 * Events: step / meta / notice / result / error  (see lib/types.ts StreamEvent)
 *
 * The API key never leaves the server; only redacted message text is sent
 * to the model (see pipeline.scrub).
 */

import { runPipeline } from "@/lib/pipeline";
import type { StreamEvent } from "@/lib/types";

export async function POST(req: Request) {
  let body: { payload?: unknown; isSample?: boolean };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (body.payload === undefined) {
    return Response.json({ error: "Missing `payload`" }, { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: StreamEvent) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        } catch {
          /* client disconnected */
        }
      };

      try {
        await runPipeline({
          payload: body.payload,
          isSample: Boolean(body.isSample),
          emit: send,
        });
      } catch (err) {
        send({
          type: "error",
          message: err instanceof Error ? err.message : "Analysis failed",
        });
      } finally {
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

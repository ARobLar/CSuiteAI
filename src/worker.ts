import { Hono, type Context } from "hono";
import { renderHTML } from "./ui";
import { loadIdentity } from "./identity";
import { newCTOSession, advanceCTO } from "./pipelines/cto";
import { newCMOSession, advanceCMO } from "./pipelines/cmo";
import { newCEOSession, advanceCEO } from "./pipelines/ceo";
import type { Env, AnySession, CTOSession, CMOSession, CEOSession } from "./types";

const app = new Hono<{ Bindings: Env }>();

// ── Frontend ──────────────────────────────────────────────────────────────

app.get("/", (c) => c.html(renderHTML()));

// ── Session helpers ───────────────────────────────────────────────────────

async function saveSession(kv: KVNamespace, s: AnySession) {
  (s as { updated_at: number }).updated_at = Date.now();
  await kv.put(s.session_id, JSON.stringify(s), { expirationTtl: 60 * 60 * 24 * 14 });
}

async function loadSession<T extends AnySession>(kv: KVNamespace, id: string): Promise<T | null> {
  const raw = await kv.get(id);
  return raw ? (JSON.parse(raw) as T) : null;
}

// ── SSE helper ────────────────────────────────────────────────────────────

function createSSE() {
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();
  const enc = new TextEncoder();
  const send = (event: string, data: string) =>
    writer.write(enc.encode(`event: ${event}\ndata: ${data}\n\n`)).catch(() => {});
  const close = () => writer.close().catch(() => {});
  return { readable, send, close };
}

function sseResponse(readable: ReadableStream) {
  return new Response(readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

// ── Shared artifact/validation emitter ───────────────────────────────────

function emitFinalState(
  agent: "cto" | "cmo" | "ceo",
  final: AnySession,
  send: (event: string, data: string) => void
) {
  const art: Record<string, unknown> = {};
  const val: Record<string, unknown> = {};

  if (agent === "cto") {
    const s = final as CTOSession;
    Object.assign(art, { l1: s.l1_artifact, l2: s.l2_artifact, l3: s.l3_artifact, l4: s.l4_artifact });
    Object.assign(val, { "L1→L2": s.l1_validation, "L2→L3": s.l2_validation, "L3→L4": s.l3_validation, "L4 final": s.l4_validation });
  } else if (agent === "cmo") {
    const s = final as CMOSession;
    Object.assign(art, { positioning: s.positioning, channel_strategy: s.channel_strategy, campaign_plan: s.campaign_plan, sales_funnel: s.sales_funnel, cs_playbook: s.cs_playbook });
    Object.assign(val, { "Positioning→Channels": s.positioning_validation, "Channels→Campaigns": s.channel_validation, "Campaigns→Funnel": s.campaign_validation, "Funnel→CS": s.funnel_validation, "CS final": s.cs_validation });
  } else {
    const s = final as CEOSession;
    Object.assign(art, { company_context: s.company_context, strategic_analysis: s.strategic_analysis, okr_framework: s.okr_framework, kpi_dashboard: s.kpi_dashboard, execution_plan: s.execution_plan });
    Object.assign(val, { "Context→Analysis": s.context_validation, "Analysis→OKRs": s.analysis_validation, "OKRs→KPIs": s.okr_validation, "KPIs→Plan": s.kpi_validation, "Plan final": s.plan_validation });
  }

  for (const [key, v] of Object.entries(art)) {
    if (v) send("artifact", JSON.stringify({ key, json: JSON.stringify(v) }));
  }
  for (const [gate, v] of Object.entries(val)) {
    if (v) send("validation", JSON.stringify({ gate, json: JSON.stringify(v) }));
  }
}

// ── CTO ───────────────────────────────────────────────────────────────────

app.post("/api/cto/sessions", async (c) => {
  const body = await c.req.json<{ brief?: string; api_key?: string }>();
  if (!body.brief?.trim()) return c.json({ error: "brief required" }, 400);
  if (!body.api_key?.trim()) return c.json({ error: "api_key required" }, 400);
  const state = newCTOSession(body.brief.trim());
  await saveSession(c.env.SESSIONS, state);
  return c.json({ session_id: state.session_id });
});

app.get("/api/cto/sessions/:id", async (c) => {
  const s = await loadSession<CTOSession>(c.env.SESSIONS, c.req.param("id") ?? "");
  return s ? c.json(s) : c.json({ error: "Not found" }, 404);
});

app.get("/api/cto/sessions/:id/run", async (c: Context<{ Bindings: Env }>) => {
  const apiKey = c.req.query("api_key") ?? c.env.ANTHROPIC_API_KEY;
  if (!apiKey) return c.json({ error: "api_key required" }, 400);
  const state = await loadSession<CTOSession>(c.env.SESSIONS, c.req.param("id") ?? "");
  if (!state) return c.json({ error: "Not found" }, 404);
  if (state.stage === "complete" || state.stage === "blocked") return c.json({ stage: state.stage });

  const { readable, send, close } = createSSE();
  c.executionCtx.waitUntil((async () => {
    try {
      const final = await advanceCTO({ state, apiKey, env: c.env,
        onToken: (t) => send("token", t.replace(/\n/g, "\\n")),
        onStageChange: (s) => send("stage", JSON.stringify({ stage: s })),
      });
      emitFinalState("cto", final, send);
      await saveSession(c.env.SESSIONS, final);
      send("complete", JSON.stringify({ stage: final.stage }));
    } catch (e) { send("error_event", e instanceof Error ? e.message : String(e)); }
    finally { close(); }
  })());
  return sseResponse(readable);
});

// ── CMO ───────────────────────────────────────────────────────────────────

app.post("/api/cmo/sessions", async (c) => {
  const body = await c.req.json<{ brief?: string; api_key?: string }>();
  if (!body.brief?.trim()) return c.json({ error: "brief required" }, 400);
  if (!body.api_key?.trim()) return c.json({ error: "api_key required" }, 400);
  const state = newCMOSession(body.brief.trim());
  await saveSession(c.env.SESSIONS, state);
  return c.json({ session_id: state.session_id });
});

app.get("/api/cmo/sessions/:id", async (c) => {
  const s = await loadSession<CMOSession>(c.env.SESSIONS, c.req.param("id") ?? "");
  return s ? c.json(s) : c.json({ error: "Not found" }, 404);
});

app.get("/api/cmo/sessions/:id/run", async (c: Context<{ Bindings: Env }>) => {
  const apiKey = c.req.query("api_key") ?? c.env.ANTHROPIC_API_KEY;
  if (!apiKey) return c.json({ error: "api_key required" }, 400);
  const state = await loadSession<CMOSession>(c.env.SESSIONS, c.req.param("id") ?? "");
  if (!state) return c.json({ error: "Not found" }, 404);
  if (state.stage === "complete" || state.stage === "blocked") return c.json({ stage: state.stage });

  const { readable, send, close } = createSSE();
  c.executionCtx.waitUntil((async () => {
    try {
      const final = await advanceCMO({ state, apiKey, env: c.env,
        onToken: (t) => send("token", t.replace(/\n/g, "\\n")),
        onStageChange: (s) => send("stage", JSON.stringify({ stage: s })),
      });
      emitFinalState("cmo", final, send);
      await saveSession(c.env.SESSIONS, final);
      send("complete", JSON.stringify({ stage: final.stage }));
    } catch (e) { send("error_event", e instanceof Error ? e.message : String(e)); }
    finally { close(); }
  })());
  return sseResponse(readable);
});

// ── CEO ───────────────────────────────────────────────────────────────────

app.post("/api/ceo/sessions", async (c) => {
  const body = await c.req.json<{ brief?: string; api_key?: string; cto_session_id?: string; cmo_session_id?: string }>();
  if (!body.brief?.trim()) return c.json({ error: "brief required" }, 400);
  if (!body.api_key?.trim()) return c.json({ error: "api_key required" }, 400);

  let ctoCtx: string | undefined;
  let cmoCtx: string | undefined;

  if (body.cto_session_id) {
    const s = await loadSession<CTOSession>(c.env.SESSIONS, body.cto_session_id);
    if (s?.l1_artifact) ctoCtx = JSON.stringify({ l1: s.l1_artifact, l2: s.l2_artifact, l4: s.l4_artifact });
  }
  if (body.cmo_session_id) {
    const s = await loadSession<CMOSession>(c.env.SESSIONS, body.cmo_session_id);
    if (s?.positioning) cmoCtx = JSON.stringify({ positioning: s.positioning, channel_strategy: s.channel_strategy, campaign_plan: s.campaign_plan });
  }

  const state = newCEOSession(body.brief.trim(), ctoCtx, cmoCtx);
  await saveSession(c.env.SESSIONS, state);
  return c.json({ session_id: state.session_id });
});

app.get("/api/ceo/sessions/:id", async (c) => {
  const s = await loadSession<CEOSession>(c.env.SESSIONS, c.req.param("id") ?? "");
  return s ? c.json(s) : c.json({ error: "Not found" }, 404);
});

app.get("/api/ceo/sessions/:id/run", async (c: Context<{ Bindings: Env }>) => {
  const apiKey = c.req.query("api_key") ?? c.env.ANTHROPIC_API_KEY;
  if (!apiKey) return c.json({ error: "api_key required" }, 400);
  const state = await loadSession<CEOSession>(c.env.SESSIONS, c.req.param("id") ?? "");
  if (!state) return c.json({ error: "Not found" }, 404);
  if (state.stage === "complete" || state.stage === "blocked") return c.json({ stage: state.stage });

  const { readable, send, close } = createSSE();
  c.executionCtx.waitUntil((async () => {
    try {
      const final = await advanceCEO({ state, apiKey, env: c.env,
        onToken: (t) => send("token", t.replace(/\n/g, "\\n")),
        onStageChange: (s) => send("stage", JSON.stringify({ stage: s })),
      });
      emitFinalState("ceo", final, send);
      await saveSession(c.env.SESSIONS, final);
      send("complete", JSON.stringify({ stage: final.stage }));
    } catch (e) { send("error_event", e instanceof Error ? e.message : String(e)); }
    finally { close(); }
  })());
  return sseResponse(readable);
});

// ── Identity API ──────────────────────────────────────────────────────────

app.get("/api/identity/:role", async (c) => {
  const role = c.req.param("role") as "ceo" | "cto" | "cmo";
  if (!["ceo", "cto", "cmo"].includes(role)) return c.json({ error: "Invalid role" }, 400);
  const identity = await loadIdentity(role, c.env);
  return c.json({ role: identity.role, role_doc: identity.role_doc });
});

export default app;

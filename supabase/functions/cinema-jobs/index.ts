// SYK Cinema AI — authenticated job-request endpoint.
// This safe starter records a request as waiting_for_provider.
// It does NOT call a video model until a provider adapter and secret are configured.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("CINEMA_ALLOWED_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return reply({ error: "sign_in_required" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !anonKey) return reply({ error: "backend_not_configured" }, 503);

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) return reply({ error: "invalid_session" }, 401);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return reply({ error: "invalid_json" }, 400); }

  const action = body.action;
  if (action === "create") {
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt || prompt.length > 12000) return reply({ error: "prompt_must_be_1_to_12000_characters" }, 400);

    const projectId = typeof body.project_id === "string" ? body.project_id : null;
    if (projectId) {
      const { data: project, error: projectError } = await userClient
        .from("cinema_projects").select("id").eq("id", projectId).maybeSingle();
      if (projectError || !project) return reply({ error: "project_not_found" }, 404);
    }

    const { data, error } = await userClient.from("cinema_generation_jobs").insert({
      user_id: userData.user.id,
      project_id: projectId,
      prompt,
      status: "waiting_for_provider",
    }).select("id,status,created_at").single();

    if (error) return reply({ error: "job_request_failed" }, 400);
    return reply({
      job: data,
      message: "Request saved. Connect a video-generation provider before rendering can start.",
      rendering_enabled: false,
    }, 201);
  }

  if (action === "list") {
    const { data, error } = await userClient.from("cinema_generation_jobs")
      .select("id,project_id,status,provider,created_at,updated_at,result_url,error_message")
      .order("created_at", { ascending: false }).limit(25);
    if (error) return reply({ error: "jobs_unavailable" }, 400);
    return reply({ jobs: data ?? [] });
  }

  return reply({ error: "unknown_action" }, 400);
});

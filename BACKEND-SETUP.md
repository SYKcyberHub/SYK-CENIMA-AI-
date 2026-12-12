# SYK Cinema AI — backend starter

This repository now includes a secure Supabase starter, but the live video renderer is **not active yet**.

## Included
- `backend/supabase-schema.sql`: user-owned projects and generation-job tables with Row Level Security.
- `supabase/functions/cinema-jobs/index.ts`: authenticated endpoint to record generation requests and list the signed-in user's jobs.
- No service-role key or video-provider secret is placed in browser code.

## Important current state
The endpoint deliberately marks new requests as `waiting_for_provider`. It does not pretend a video was generated. A real provider adapter, provider account/API access, and server-side secret are required before rendering can run. Current public video-model API offerings generally do not provide unlimited free generation; check the provider's current pricing before enabling paid calls.

## Safe setup (use a NEW dedicated Supabase project)
Do not reuse or modify another SYK project's database. In the new project's SQL Editor, run `backend/supabase-schema.sql`.

Deploy the function from a Supabase CLI environment:
```sh
supabase functions deploy cinema-jobs
```

Set `CINEMA_ALLOWED_ORIGIN` to the exact published site origin (for example, your GitHub Pages origin) in Edge Function secrets. Do not use a wildcard in production. Supabase supplies `SUPABASE_URL` and the legacy `SUPABASE_ANON_KEY` to the function runtime; never add a service-role/secret key to `Index.html`.

## What is still needed to activate real rendering
1. A dedicated Supabase project URL and browser-safe publishable/anon key.
2. A video-generation provider account and API key (stored only as an Edge Function secret).
3. The provider's documented create-job and job-status API contract, then a provider-specific adapter and webhook/polling handler.
4. Frontend sign-in and project sync integration.

Until those are configured, the existing studio remains a local film planner and prompt builder. No external API charges are made by this starter.

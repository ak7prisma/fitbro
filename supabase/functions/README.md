# Supabase Edge Functions

## ai-food-estimate

Food recognition menggunakan **Gemini Vision** (server-side) via Edge Function ini (atau proxy dev lokal `src/app/api/ai+api.ts` action `food-estimate`).

Behavior:
- Validates bearer JWT (`verify_jwt = true`)
- Applies per-user in-memory rate limit
- Accepts compressed food image (base64) + mime type (opt-in from client)
- Calls Gemini Vision (`@google/genai`) with strict JSON schema
- Validates response with Zod and returns safe JSON: detected items (`name`, `confidence`, `estimated_grams`, `notes`) + `limitations_note`
- **Does not compute final nutrition**; client maps names to local TKPI and calculates nutrition deterministically from user-confirmed grams

Required secrets/env:
- `GEMINI_API_KEY` (or `GOOGLE_AI_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY`)
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY` (or fallback key for JWT validation)

Deploy:
```bash
supabase functions deploy ai-food-estimate
```

# Supabase Edge Functions (GYM EVAL)

## ai-food-estimate

Public endpoint (client): `POST /functions/v1/ai-food-estimate`

Behavior:
- Requires Supabase JWT (`Authorization: Bearer <token>`)
- Rate limit: 20 requests/day per user (in-memory per function instance; replace with DB-backed limiter for production hardening)
- Forwards image to FastAPI YOLO service (`POST {FASTAPI_FOOD_URL}/v1/infer`)
- Returns Zod-validated structured detections + TKPI mapping status (no nutrient hallucination)

Required secrets/env (Supabase function secrets):
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (optional now, needed for DB-backed rate limit)
- `FASTAPI_FOOD_URL` (e.g. `https://your-fastapi-host`)
- `FASTAPI_FOOD_SECRET` (must match FastAPI `INTERNAL_SERVICE_SECRET`)

FastAPI (separate service) env:
- `INTERNAL_SERVICE_SECRET`

Notes:
- Gemini Vision is not used for food recognition.
- Nutrition must be calculated deterministically from validated TKPI + confirmed grams (Phase 4/next integration step).

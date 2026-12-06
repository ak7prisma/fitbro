# Food Recognition Service (V1)

Server-side Indonesian food detection for FitBro.

## Scope

- Pretrained model only: `wuriyanto/yolo8-indonesian-food-detection-v1` (YOLOv8n)
- No training, no fine-tuning, no dataset download
- No Gemini Vision / no cloud vision fallback
- Returns detection labels, confidence, and bounding boxes; nutrition is calculated by the app using TKPI + confirmed grams

## Architecture

Expo app -> Supabase Edge Function `ai-food-estimate` (JWT/rate limit/validation) -> this FastAPI service (internal secret) -> Edge Function -> app.

This service must run separately from Expo and Supabase Edge Functions.

## Setup

```bash
cd ml/food_recognition
python -m venv .venv
# Windows PowerShell
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

## Download and verify model

```bash
python scripts/download_model.py
```

The script inspects the Hugging Face repo, downloads the inference weights (`model.pt`), verifies Ultralytics can load it, and writes `models/model-meta.json`.

## Run

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload
```

## Endpoints

- `GET /health`
- `GET /v1/model`
- `POST /v1/infer` (multipart field `image`; header `X-Internal-Secret` when configured)

Example:

```bash
curl -X POST http://localhost:8001/v1/infer ^
  -H "X-Internal-Secret: change-me-in-production" ^
  -F "image=@test-images/sample.jpg"
```

## Test inference

```bash
python scripts/test_inference.py --input test-images --output test-results
```

Outputs JSON and annotated images with bounding boxes for manual inspection.

## Model classes (from Hugging Face config)

0. Ayam Goreng
1. Bakso
2. Capcay
3. Mie Goreng
4. Nasi Goreng
5. Pempek
6. Rendang Sapi
7. Sate
8. Tahu Goreng
9. Tempe Goreng
10. Terong Balado
11. Tumis Kangkung

Classes outside this list must be handled as manual/unmapped in the nutrition flow.

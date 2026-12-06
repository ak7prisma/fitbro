# YOLOv8 Indonesian Food Detection v1 — Model Classes

Source: https://huggingface.co/wuriyanto/yolo8-indonesian-food-detection-v1  
Model: `model.pt` (YOLOv8n, Ultralytics)  
Downloaded local file: `models/indonesian_food_yolov8n.pt`  
Metadata: `models/model-meta.json`

## Supported classes (12)

| ID | Class name (model) | Suggested TKPI mapping status |
|---:|---|---|
| 0 | Ayam Goreng | exact/approximate (confirm TKPI item) |
| 1 | Bakso | exact/approximate (confirm TKPI item) |
| 2 | Capcay | exact/approximate (confirm TKPI item) |
| 3 | Mie Goreng | exact/approximate (confirm TKPI item) |
| 4 | Nasi Goreng | exact/approximate (confirm TKPI item) |
| 5 | Pempek | exact/approximate (confirm TKPI item) |
| 6 | Rendang Sapi | exact/approximate (confirm TKPI item) |
| 7 | Sate | approximate (type-specific in TKPI) |
| 8 | Tahu Goreng | exact/approximate (confirm TKPI item) |
| 9 | Tempe Goreng | exact/approximate (confirm TKPI item) |
| 10 | Terong Balado | approximate (confirm TKPI item) |
| 11 | Tumis Kangkung | exact/approximate (confirm TKPI item) |

## Notes / limitations

- Model only detects the 12 classes above; other foods must go to manual entry (`unmapped`).
- Low-confidence or visually similar classes (e.g. tahu/tempe) require user correction.
- Bounding box does not represent food weight/grams.
- Nutrition values must come from validated TKPI 2017 data, not from model output.
- Do not claim accuracy without real evaluation on project photos.

# FIXTRACE AI Verification & Comparison Pipeline

## 1. Pipeline Stages

1. **Image Validation & Privacy Sanitization (`utils/file_validation.py`)**
   - Restricts uploads to `.jpg`, `.jpeg`, `.png` under 10 MB.
   - Verifies image integrity using Pillow (`Image.verify()`).
   - Strips EXIF metadata (camera serials, embedded GPS tags) before saving and computes SHA-256 integrity hashes.
2. **Preprocessing & Scene Quality Diagnostics (`utils/image_processing.py`)**
   - Resizes consistently to `640x480` and applies CLAHE luminance normalization.
   - Computes mean brightness, contrast standard deviation, and Laplacian sharpness variance to flag `low_illumination`, `overexposed_glare`, `motion_or_focus_blur`, or `low_scene_contrast`.
3. **Hybrid Road Infrastructure Detection (`services/vision_service.py`)**
   - **Ultralytics YOLOv8n** (optional when weights exist at `ai/models/yolov8n.pt`): detects general COCO traffic-scene classes (`stop sign`, `traffic light`, vehicles, pedestrians).
   - **Deterministic OpenCV Analyzers**:
     - *Signage (`speed_limit_sign`, `warning_sign`, `chevron_sign`, `traffic_sign`)*: HSV red/yellow/blue masking + circularity/polygon vertex scoring + saturation & edge density condition grading.
     - *Pedestrian Crossings*: Lower-ROI white stripe periodicity and paint coverage ratio.
     - *Rumble Strips*: High-frequency transverse yellow/white banding transitions across carriageway ROI.
     - *Road Markings*: Hough line segment detection on white/yellow pavement paint masks.
     - *Crash Barriers*: Horizontal metallic rail contour continuity and alignment spread analysis.
     - *Streetlights*: Upper-frame luminaire luminance clusters paired with vertical pole segments.
4. **Before-and-After Comparison (`services/comparison_service.py`)**
   - Uses OpenCV ORB keypoint matching + RANSAC homography alignment (`cv2.findHomography` + `cv2.warpPerspective`) when `>= 10` geometric inliers match.
   - Computes structural similarity (SSIM-like luminance/contrast/structure index) and HSV Bhattacharyya color distance.
   - Explicitly warns when camera angles differ and never declares infrastructure deterioration solely from low pixel similarity.
5. **Optional Multimodal Interpretation (`services/ai_service.py`)**
   - If `GEMINI_API_KEY` is configured, sends the before/after frames and CV detections to Gemini Vision for structured qualitative corroboration.
   - If unavailable or offline, cleanly falls back to the local CV pipeline.

## 2. Responsible AI Safeguards & Model Transparency

- Confidence scores reflect CV feature match strength (or YOLO box score), **not** validated real-world detection accuracy.
- `/api/verification/model-status` and the AI Verification Center surface `model_source`, `dataset_validation_status`, and `validated_on_real_indian_roads` metadata on every prediction.
- Unsupported infrastructure classes, unvalidated model versions, poor illumination/night-time frames, blur, severe occlusion/low contrast, and viewpoint mismatches automatically trigger explicit `uncertainty_flags` and `requires_human_review = True`.
- Automated detection never certifies IRC engineering compliance, sign legibility distance, or night retroreflectivity.

See [INDIAN_ROAD_DATASETS.md](INDIAN_ROAD_DATASETS.md) and [../ai/REAL_WORLD_VALIDATION_PLAN.md](../ai/REAL_WORLD_VALIDATION_PLAN.md) for dataset research, class taxonomy, and field validation plans.

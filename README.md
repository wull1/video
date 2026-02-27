# Avatar Motion Control Studio (Local-first)

Avatar Motion Control Studio lets you upload a **synthetic rigged avatar** and a **reference MP4 dance/motion video**, extract pose landmarks locally, retarget to humanoid bones, and render an output MP4 with a safety watermark.

## Safety constraints enforced
- ✅ Avatar input accepts only `.vrm` by default, plus optional `.fbx` / `.glb` with humanoid skeleton.
- ✅ Portrait images are explicitly rejected for avatar upload (`.png`, `.jpg`, etc.).
- ✅ No face swap, identity transfer, or photorealistic reenactment pipeline is implemented.
- ✅ Consent checkbox required before job creation.
- ✅ Output video includes visible watermark: `Synthetic avatar animation`.

## Monorepo structure

```
.
├── apps
│   ├── api
│   └── web
├── services
│   └── pose
├── packages
│   └── shared
└── data
    └── jobs
```

## Requirements
- Node.js 18+
- Python 3.10+
- ffmpeg available in PATH
- Python deps:
  - `fastapi`
  - `uvicorn`
  - `mediapipe`
  - `opencv-python`
  - `numpy`

## Install

```bash
npm install
pip install -r services/pose/requirements.txt
```

## Run (dev)

```bash
npm run dev
```

This starts:
- React web app on `http://localhost:5173`
- Express API on `http://localhost:4000`
- FastAPI pose service on `http://localhost:8000`

## Build and start

```bash
npm run build
npm run start
```

## API overview

### `POST /api/jobs`
Multipart fields:
- `avatar`: `.vrm` (default), optional `.fbx` or `.glb`
- `video`: `.mp4`
- `settings`: JSON string (`fps`, `resolution`, `smoothing`, `smoothingAlpha`, `cameraDistance`)
- `consent`: must be `true`

### `GET /api/jobs/:id`
Returns status, progress, logs, and output URL when complete.

### `POST /api/jobs/:id/cancel`
Requests cancellation.

Static outputs are served at `/data/jobs/<id>/...`.

## Pose extraction service

`POST /pose/extract`

Input:
```json
{
  "video_path": "/absolute/path/to/video.mp4",
  "fps": 30,
  "use_openpose": false
}
```

Output:
```json
{
  "pose_path": "/absolute/path/to/pose_timeline.json"
}
```

Pose JSON format:
```json
{
  "fps": 30,
  "frames": [
    {
      "t": 0.0,
      "landmarks": [
        { "x": 0.1, "y": 0.2, "z": -0.05, "v": 0.98 }
      ]
    }
  ]
}
```

## Rendering pipeline
1. API receives upload and stores files in `data/jobs/<id>/`.
2. Pose service extracts per-frame MediaPipe landmarks.
3. Retargeting maps landmarks to humanoid bone rotations (hips/spine/chest/neck/head/arms/legs).
4. EMA smoothing can be enabled.
5. Puppeteer + Three.js + `@pixiv/three-vrm` renders PNG frames headlessly.
6. ffmpeg assembles MP4 and overlays watermark text.

## OpenPose optional mode
A request field `use_openpose=true` is included, but OpenPose is not bundled. You can extend `services/pose/main.py` to call an installed OpenPose CLI and emit the same timeline JSON schema.

## Sample flow
1. Start the stack with `npm run dev`.
2. Open `http://localhost:5173`.
3. Upload any rigged VRM avatar and a short MP4 dance clip.
4. Check consent and choose settings (e.g., 30 fps, 720p, smoothing on).
5. Click **Start** and monitor logs on the Job page.
6. On completion, preview and download `output.mp4`.

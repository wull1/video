from __future__ import annotations

import json
from pathlib import Path

import cv2
import mediapipe as mp
import uvicorn
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="Pose Extractor Service")


class PoseRequest(BaseModel):
    video_path: str
    fps: int = Field(default=30)
    use_openpose: bool = Field(default=False)


class PoseResponse(BaseModel):
    pose_path: str


def _sample_step(source_fps: float, target_fps: int) -> int:
    if target_fps <= 0:
        return 1
    if source_fps <= 0:
        return 1
    return max(1, int(round(source_fps / target_fps)))


def _extract_with_mediapipe(video_path: Path, fps: int) -> Path:
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise RuntimeError(f"Cannot open video: {video_path}")

    source_fps = cap.get(cv2.CAP_PROP_FPS) or fps
    step = _sample_step(source_fps, fps)

    pose = mp.solutions.pose.Pose(
        static_image_mode=False,
        model_complexity=2,
        min_detection_confidence=0.5,
        min_tracking_confidence=0.5,
    )

    timeline = {"fps": fps, "frames": []}
    frame_index = 0
    output_path = video_path.with_name("pose_timeline.json")

    while True:
        ok, frame = cap.read()
        if not ok:
            break

        if frame_index % step != 0:
            frame_index += 1
            continue

        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        result = pose.process(rgb)

        if result.pose_landmarks:
            landmarks = [
                {
                    "x": float(lm.x),
                    "y": float(lm.y),
                    "z": float(lm.z),
                    "v": float(lm.visibility),
                }
                for lm in result.pose_landmarks.landmark
            ]
        else:
            landmarks = [{"x": 0.0, "y": 0.0, "z": 0.0, "v": 0.0} for _ in range(33)]

        timeline["frames"].append({"t": len(timeline["frames"]) / fps, "landmarks": landmarks})
        frame_index += 1

    cap.release()
    pose.close()

    output_path.write_text(json.dumps(timeline, indent=2), encoding="utf-8")
    return output_path


@app.get("/health")
def health() -> dict[str, bool]:
    return {"ok": True}


@app.post("/pose/extract", response_model=PoseResponse)
def extract_pose(payload: PoseRequest) -> PoseResponse:
    video_path = Path(payload.video_path)
    if not video_path.exists():
        raise HTTPException(status_code=404, detail="video_path does not exist")

    if payload.use_openpose:
        raise HTTPException(
            status_code=400,
            detail="OpenPose optional mode is not bundled. Install OpenPose separately and integrate command path.",
        )

    try:
        pose_path = _extract_with_mediapipe(video_path, payload.fps)
        return PoseResponse(pose_path=str(pose_path))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Pose extraction failed: {exc}") from exc


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)

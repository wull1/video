import fs from "node:fs/promises";
import path from "node:path";
import type { PoseTimeline } from "@amcs/shared";

interface EulerRotation {
  x: number;
  y: number;
  z: number;
}

interface RetargetFrame {
  t: number;
  bones: Record<string, EulerRotation>;
}

interface RetargetTimeline {
  fps: number;
  frames: RetargetFrame[];
}

const vector = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => ({
  x: b.x - a.x,
  y: b.y - a.y,
  z: b.z - a.z
});

const anglesFromVector = (v: { x: number; y: number; z: number }): EulerRotation => ({
  x: Math.atan2(v.y, Math.hypot(v.x, v.z)),
  y: Math.atan2(v.x, Math.hypot(v.y, v.z)),
  z: Math.atan2(v.z, Math.hypot(v.x, v.y))
});

const em = (prev: EulerRotation, next: EulerRotation, alpha: number): EulerRotation => ({
  x: prev.x + alpha * (next.x - prev.x),
  y: prev.y + alpha * (next.y - prev.y),
  z: prev.z + alpha * (next.z - prev.z)
});

export const createRetargetTimeline = async (
  posePath: string,
  outputDir: string,
  smoothing: boolean,
  alpha: number
): Promise<string> => {
  const pose = JSON.parse(await fs.readFile(posePath, "utf-8")) as PoseTimeline;
  const frames: RetargetFrame[] = [];
  let previous: Record<string, EulerRotation> | null = null;

  for (const frame of pose.frames) {
    const lm = frame.landmarks;
    const leftShoulder = lm[11];
    const rightShoulder = lm[12];
    const leftElbow = lm[13];
    const rightElbow = lm[14];
    const leftWrist = lm[15];
    const rightWrist = lm[16];
    const leftHip = lm[23];
    const rightHip = lm[24];
    const leftKnee = lm[25];
    const rightKnee = lm[26];
    const leftAnkle = lm[27];
    const rightAnkle = lm[28];
    const nose = lm[0];

    const hipsMid = { x: (leftHip.x + rightHip.x) / 2, y: (leftHip.y + rightHip.y) / 2, z: (leftHip.z + rightHip.z) / 2 };
    const shouldersMid = { x: (leftShoulder.x + rightShoulder.x) / 2, y: (leftShoulder.y + rightShoulder.y) / 2, z: (leftShoulder.z + rightShoulder.z) / 2 };

    const current: Record<string, EulerRotation> = {
      hips: anglesFromVector(vector(hipsMid, shouldersMid)),
      spine: anglesFromVector(vector(hipsMid, shouldersMid)),
      chest: anglesFromVector(vector(hipsMid, shouldersMid)),
      neck: anglesFromVector(vector(shouldersMid, nose)),
      head: anglesFromVector(vector(shouldersMid, nose)),
      upperArmL: anglesFromVector(vector(leftShoulder, leftElbow)),
      lowerArmL: anglesFromVector(vector(leftElbow, leftWrist)),
      upperArmR: anglesFromVector(vector(rightShoulder, rightElbow)),
      lowerArmR: anglesFromVector(vector(rightElbow, rightWrist)),
      upperLegL: anglesFromVector(vector(leftHip, leftKnee)),
      lowerLegL: anglesFromVector(vector(leftKnee, leftAnkle)),
      upperLegR: anglesFromVector(vector(rightHip, rightKnee)),
      lowerLegR: anglesFromVector(vector(rightKnee, rightAnkle))
    };

    if (smoothing && previous) {
      for (const key of Object.keys(current)) {
        current[key] = em(previous[key], current[key], alpha);
      }
    }

    previous = current;
    frames.push({ t: frame.t, bones: current });
  }

  const output = path.join(outputDir, "retarget_timeline.json");
  await fs.writeFile(output, JSON.stringify({ fps: pose.fps, frames } satisfies RetargetTimeline, null, 2));
  return output;
};

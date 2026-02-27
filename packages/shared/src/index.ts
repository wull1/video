import { z } from "zod";

export const allowedAvatarExtensions = [".vrm", ".fbx", ".glb"] as const;
export const allowedVideoExtensions = [".mp4"] as const;
export const forbiddenAvatarExtensions = [".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif"] as const;

export const settingsSchema = z.object({
  fps: z.union([z.literal(24), z.literal(30)]),
  resolution: z.union([z.literal("720p"), z.literal("1080p")]),
  smoothing: z.boolean(),
  smoothingAlpha: z.number().min(0.01).max(0.99).default(0.35),
  cameraDistance: z.number().min(1).max(8)
});

export type JobSettings = z.infer<typeof settingsSchema>;

export const jobStatusSchema = z.union([
  z.literal("queued"),
  z.literal("running"),
  z.literal("done"),
  z.literal("error"),
  z.literal("canceled")
]);

export type JobStatus = z.infer<typeof jobStatusSchema>;

export interface JobState {
  id: string;
  status: JobStatus;
  progress: number;
  logs: string[];
  settings: JobSettings;
  avatarFileName: string;
  videoFileName: string;
  outputUrl?: string;
  errorMessage?: string;
}

export interface PoseLandmark {
  x: number;
  y: number;
  z: number;
  v: number;
}

export interface PoseFrame {
  t: number;
  landmarks: PoseLandmark[];
}

export interface PoseTimeline {
  fps: number;
  frames: PoseFrame[];
}

export const createDefaultSettings = (): JobSettings => ({
  fps: 30,
  resolution: "1080p",
  smoothing: true,
  smoothingAlpha: 0.35,
  cameraDistance: 3.5
});

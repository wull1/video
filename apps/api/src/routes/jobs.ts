import express from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs/promises";
import { v4 as uuid } from "uuid";
import {
  allowedAvatarExtensions,
  allowedVideoExtensions,
  forbiddenAvatarExtensions,
  settingsSchema,
  type JobSettings
} from "@amcs/shared";
import { ensureDir, extname, jobsRoot } from "../utils/files.js";
import { jobStore } from "../services/job-store.js";
import { runJob } from "../services/job-runner.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 250 * 1024 * 1024 } });

export const jobsRouter = express.Router();

jobsRouter.post("/", upload.fields([{ name: "avatar", maxCount: 1 }, { name: "video", maxCount: 1 }]), async (req, res) => {
  try {
    const files = req.files as Record<string, Express.Multer.File[]>;
    const avatar = files?.avatar?.[0];
    const video = files?.video?.[0];
    if (!avatar || !video) {
      return res.status(400).json({ error: "Both avatar and video files are required" });
    }

    const avatarExt = extname(avatar.originalname);
    const videoExt = extname(video.originalname);

    if (forbiddenAvatarExtensions.includes(avatarExt as (typeof forbiddenAvatarExtensions)[number])) {
      return res.status(400).json({ error: "Portrait photos are forbidden. Upload synthetic avatars only (.vrm default, .fbx/.glb optional)." });
    }

    if (!allowedAvatarExtensions.includes(avatarExt as (typeof allowedAvatarExtensions)[number])) {
      return res.status(400).json({ error: "Invalid avatar file type. Accepted: .vrm (default), .fbx, .glb" });
    }

    if (!allowedVideoExtensions.includes(videoExt as (typeof allowedVideoExtensions)[number])) {
      return res.status(400).json({ error: "Invalid video file type. Accepted: .mp4" });
    }

    if (!req.body.settings) {
      return res.status(400).json({ error: "settings JSON is required" });
    }

    let settings: JobSettings;
    try {
      settings = settingsSchema.parse(JSON.parse(req.body.settings));
    } catch (error) {
      return res.status(400).json({ error: "Invalid settings payload", detail: String(error) });
    }

    const consent = req.body.consent === "true";
    if (!consent) {
      return res.status(400).json({ error: "Consent is required: I own the rights to this avatar and the reference video" });
    }

    const id = uuid();
    const jobDir = path.join(jobsRoot, id);
    await ensureDir(jobDir);

    const avatarPath = path.join(jobDir, `avatar${avatarExt}`);
    const videoPath = path.join(jobDir, `video${videoExt}`);

    await fs.writeFile(avatarPath, avatar.buffer);
    await fs.writeFile(videoPath, video.buffer);

    jobStore.create({
      id,
      dir: jobDir,
      avatarPath,
      videoPath,
      status: "queued",
      progress: 0,
      logs: [new Date().toISOString() + " Job queued"],
      settings,
      avatarFileName: avatar.originalname,
      videoFileName: video.originalname
    });

    runJob(id).catch((error) => {
      jobStore.appendLog(id, `Unhandled runner error: ${String(error)}`);
      jobStore.update(id, { status: "error", errorMessage: String(error) });
    });

    return res.status(201).json({ id });
  } catch (error) {
    return res.status(500).json({ error: "Failed to create job", detail: String(error) });
  }
});

jobsRouter.get("/:id", (req, res) => {
  const job = jobStore.get(req.params.id);
  if (!job) return res.status(404).json({ error: "Job not found" });

  return res.json({
    id: job.id,
    status: job.status,
    progress: job.progress,
    logs: job.logs,
    outputUrl: job.outputUrl,
    errorMessage: job.errorMessage
  });
});

jobsRouter.post("/:id/cancel", (req, res) => {
  const job = jobStore.get(req.params.id);
  if (!job) return res.status(404).json({ error: "Job not found" });
  jobStore.update(job.id, { canceled: true });
  jobStore.appendLog(job.id, "Cancellation requested");
  return res.json({ ok: true });
});

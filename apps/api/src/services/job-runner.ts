import path from "node:path";
import { createRetargetTimeline } from "../render/retarget.js";
import { assembleMp4, renderFrames } from "../render/render-runner.js";
import { extractPoseTimeline } from "./pose-client.js";
import { jobStore } from "./job-store.js";

const resolutionMap = {
  "720p": { width: 1280, height: 720 },
  "1080p": { width: 1920, height: 1080 }
};

export const runJob = async (id: string): Promise<void> => {
  const job = jobStore.get(id);
  if (!job) return;

  try {
    jobStore.update(id, { status: "running", progress: 5 });
    jobStore.appendLog(id, "Job started");

    const posePath = await extractPoseTimeline(job.videoPath, job.settings.fps, false);
    if (jobStore.get(id)?.canceled) throw new Error("Job canceled by user");
    jobStore.update(id, { posePath, progress: 30 });
    jobStore.appendLog(id, `Pose extraction complete: ${posePath}`);

    const retargetPath = await createRetargetTimeline(
      posePath,
      job.dir,
      job.settings.smoothing,
      job.settings.smoothingAlpha
    );
    jobStore.update(id, { progress: 45 });
    jobStore.appendLog(id, `Retarget timeline generated: ${retargetPath}`);

    const dims = resolutionMap[job.settings.resolution];
    const framesDir = await renderFrames(
      job.dir,
      job.avatarPath,
      retargetPath,
      dims.width,
      dims.height,
      job.settings.cameraDistance,
      (line) => jobStore.appendLog(id, line)
    );

    if (jobStore.get(id)?.canceled) throw new Error("Job canceled by user");
    jobStore.update(id, { progress: 80 });

    const outputPath = path.join(job.dir, "output.mp4");
    await assembleMp4(framesDir, outputPath, job.settings.fps, job.videoPath, (line) => jobStore.appendLog(id, line));

    jobStore.update(id, {
      progress: 100,
      status: "done",
      outputPath,
      outputUrl: `/data/jobs/${id}/output.mp4`
    });
    jobStore.appendLog(id, "Job completed successfully");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    if (message.includes("canceled")) {
      jobStore.update(id, { status: "canceled", errorMessage: message });
      jobStore.appendLog(id, "Job canceled");
      return;
    }
    jobStore.update(id, { status: "error", errorMessage: message });
    jobStore.appendLog(id, `Job failed: ${message}`);
  }
};

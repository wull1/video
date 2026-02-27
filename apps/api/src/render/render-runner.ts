import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { spawn } from "node:child_process";
import puppeteer from "puppeteer";

interface RetargetTimeline {
  fps: number;
  frames: Array<{ t: number; bones: Record<string, { x: number; y: number; z: number }> }>;
}

export const renderFrames = async (
  jobDir: string,
  avatarPath: string,
  timelinePath: string,
  width: number,
  height: number,
  cameraDistance: number,
  onLog: (line: string) => void
): Promise<string> => {
  const framesDir = path.join(jobDir, "frames");
  await fs.mkdir(framesDir, { recursive: true });

  const timeline = JSON.parse(await fs.readFile(timelinePath, "utf-8")) as RetargetTimeline;

  const browser = await puppeteer.launch({ headless: true, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width, height } });

  const rendererHtml = path.join(process.cwd(), "src", "render", "renderer.html");
  const url = `${pathToFileURL(rendererHtml).href}?avatar=${encodeURIComponent(avatarPath)}&cameraDistance=${cameraDistance}`;
  await page.goto(url, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => (window as any).__ready === true, { timeout: 120000 });
  await page.evaluate(
    ({ width: w, height: h }) => {
      (window as any).__setSize(w, h);
    },
    { width, height }
  );

  for (let i = 0; i < timeline.frames.length; i += 1) {
    const frame = timeline.frames[i];
    await page.evaluate((bones) => {
      (window as any).__applyPoseFrame(bones);
    }, frame.bones);
    const framePath = path.join(framesDir, `frame_${String(i + 1).padStart(6, "0")}.png`);
    await page.screenshot({ path: framePath, type: "png" });
    if ((i + 1) % 15 === 0) onLog(`Rendered ${i + 1}/${timeline.frames.length} frames`);
  }

  await browser.close();
  return framesDir;
};

export const assembleMp4 = async (
  framesDir: string,
  outputPath: string,
  fps: number,
  referenceVideoPath: string,
  onLog: (line: string) => void
): Promise<void> => {
  const watermark = "Synthetic avatar animation";
  const args = [
    "-y",
    "-framerate",
    String(fps),
    "-i",
    path.join(framesDir, "frame_%06d.png"),
    "-i",
    referenceVideoPath,
    "-filter_complex",
    `[0:v]drawtext=text='${watermark}':x=w-tw-20:y=h-th-20:fontcolor=white:fontsize=24:box=1:boxcolor=black@0.6[v]`,
    "-map",
    "[v]",
    "-map",
    "1:a?",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    outputPath
  ];

  await new Promise<void>((resolve, reject) => {
    const ffmpeg = spawn("ffmpeg", args);
    ffmpeg.stderr.on("data", (data) => onLog(`[ffmpeg] ${String(data).trim()}`));
    ffmpeg.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}`));
    });
  });
};

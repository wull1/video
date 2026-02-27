import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createDefaultSettings } from "@amcs/shared";
import { createJob } from "../lib/api";
import { Card } from "../components/ui/Card";
import { Dropzone } from "../components/ui/Dropzone";
import { Select } from "../components/ui/Select";
import { Toggle } from "../components/ui/Toggle";
import { Slider } from "../components/ui/Slider";
import { Checkbox } from "../components/ui/Checkbox";
import { Button } from "../components/ui/Button";
import { Toast } from "../components/ui/Toast";
import { useToasts } from "../hooks/useToasts";

export function HomePage() {
  const navigate = useNavigate();
  const [avatar, setAvatar] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState(createDefaultSettings());
  const { toasts, pushToast, removeToast } = useToasts();

  const start = async () => {
    setError(null);
    if (!avatar || !video) return setError("Upload both avatar and reference video.");
    if (!consent) return setError("Consent is required.");

    setLoading(true);
    try {
      const form = new FormData();
      form.append("avatar", avatar);
      form.append("video", video);
      form.append("consent", String(consent));
      form.append("settings", JSON.stringify(settings));
      const { id } = await createJob(form);
      pushToast({ type: "success", title: "Job started", message: "Redirecting to job details..." });
      navigate(`/jobs/${id}`);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Failed to start job";
      setError(message);
      pushToast({ type: "error", title: "Unable to start job", message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="space-y-6">
      <section className="space-y-2">
        <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Create a new animation job</h2>
        <p className="max-w-3xl text-sm text-slate-600 dark:text-slate-300">
          Upload a rigged synthetic avatar and an MP4 reference clip. The system extracts pose, retargets motion, and renders a watermarked output locally.
        </p>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <Dropzone
            id="avatar-upload"
            title="Avatar upload"
            accept=".vrm,.fbx,.glb"
            file={avatar}
            onFileChange={setAvatar}
            hint="Accepted: .vrm (default), .fbx, .glb. Portrait images are blocked for safety."
          />
        </Card>
        <Card>
          <Dropzone
            id="video-upload"
            title="Reference video"
            accept=".mp4"
            file={video}
            onFileChange={setVideo}
            hint="Accepted: .mp4 only. Use short clips for faster turnaround."
          />
        </Card>
      </div>

      <Card className="space-y-4">
        <h3 className="text-lg font-semibold">Render settings</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span className="font-medium">FPS</span>
            <Select
              aria-label="frames per second"
              value={settings.fps}
              onChange={(e) => setSettings((s) => ({ ...s, fps: Number(e.target.value) as 24 | 30 }))}
            >
              <option value={24}>24 FPS</option>
              <option value={30}>30 FPS</option>
            </Select>
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium">Resolution</span>
            <Select
              aria-label="output resolution"
              value={settings.resolution}
              onChange={(e) => setSettings((s) => ({ ...s, resolution: e.target.value as "720p" | "1080p" }))}
            >
              <option value="720p">1280 × 720</option>
              <option value="1080p">1920 × 1080</option>
            </Select>
          </label>
          <Toggle
            id="smoothing-toggle"
            label="EMA smoothing"
            checked={settings.smoothing}
            onChange={(checked) => setSettings((s) => ({ ...s, smoothing: checked }))}
          />
          <label className="space-y-2 text-sm">
            <span className="flex items-center justify-between font-medium">
              Camera distance
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs dark:bg-zinc-800">{settings.cameraDistance.toFixed(1)}</span>
            </span>
            <Slider
              min={1}
              max={8}
              step={0.1}
              value={settings.cameraDistance}
              onChange={(e) => setSettings((s) => ({ ...s, cameraDistance: Number(e.target.value) }))}
            />
          </label>
        </div>
      </Card>

      <Card className="space-y-4">
        <label htmlFor="consent" className="flex items-start gap-3 text-sm">
          <Checkbox id="consent" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>
            I own the rights to this avatar and the reference video.
            <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
              This tool only supports synthetic avatar animation and always watermarks outputs.
            </span>
          </span>
        </label>

        {error ? (
          <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        ) : null}

        <div className="flex items-center gap-3">
          <Button disabled={loading} onClick={start} aria-busy={loading}>
            {loading ? "Starting..." : "Start job"}
          </Button>
          <p className="text-xs text-slate-500 dark:text-slate-400">Output includes watermark: Synthetic avatar animation</p>
        </div>
      </Card>

      <div className="fixed right-4 top-20 z-50 flex w-full max-w-sm flex-col gap-3">
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onClose={removeToast} />
        ))}
      </div>
    </main>
  );
}

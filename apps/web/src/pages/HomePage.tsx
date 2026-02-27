import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createDefaultSettings } from "@amcs/shared";
import { createJob } from "../lib/api";

export function HomePage() {
  const navigate = useNavigate();
  const [avatar, setAvatar] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState(createDefaultSettings());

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
      navigate(`/jobs/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to start job");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-8">
      <h1 className="text-3xl font-bold">Avatar Motion Control Studio</h1>
      <p className="text-sm text-slate-300">Upload a synthetic avatar and reference video to produce local avatar animation output.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-slate-700 p-4">
          <h2 className="mb-2 font-semibold">VRM Upload</h2>
          <input className="w-full" type="file" accept=".vrm,.fbx,.glb" onChange={(e) => setAvatar(e.target.files?.[0] ?? null)} />
          <p className="mt-2 text-xs text-slate-400">Portrait images are blocked for safety.</p>
        </div>
        <div className="rounded-lg border border-slate-700 p-4">
          <h2 className="mb-2 font-semibold">Video Upload</h2>
          <input className="w-full" type="file" accept=".mp4" onChange={(e) => setVideo(e.target.files?.[0] ?? null)} />
        </div>
      </div>

      <div className="rounded-lg border border-slate-700 p-4 space-y-3">
        <h2 className="font-semibold">Settings</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="flex flex-col text-sm">FPS
            <select className="mt-1 rounded bg-slate-900 p-2" value={settings.fps} onChange={(e) => setSettings((s) => ({ ...s, fps: Number(e.target.value) as 24 | 30 }))}>
              <option value={24}>24</option>
              <option value={30}>30</option>
            </select>
          </label>
          <label className="flex flex-col text-sm">Resolution
            <select className="mt-1 rounded bg-slate-900 p-2" value={settings.resolution} onChange={(e) => setSettings((s) => ({ ...s, resolution: e.target.value as "720p" | "1080p" }))}>
              <option value="720p">720p</option>
              <option value="1080p">1080p</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm mt-2">
            <input type="checkbox" checked={settings.smoothing} onChange={(e) => setSettings((s) => ({ ...s, smoothing: e.target.checked }))} />
            Smoothing (EMA)
          </label>
          <label className="flex flex-col text-sm">Camera Distance: {settings.cameraDistance.toFixed(1)}
            <input type="range" min={1} max={8} step={0.1} value={settings.cameraDistance} onChange={(e) => setSettings((s) => ({ ...s, cameraDistance: Number(e.target.value) }))} />
          </label>
        </div>
      </div>

      <label className="flex items-center gap-2 rounded border border-slate-700 p-3 text-sm">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        I own the rights to this avatar and the reference video.
      </label>

      {error && <p className="rounded bg-red-900/40 p-2 text-sm text-red-200">{error}</p>}

      <button disabled={loading} onClick={start} className="rounded bg-cyan-500 px-5 py-2 font-semibold text-slate-950 disabled:opacity-50">
        {loading ? "Starting..." : "Start"}
      </button>
    </main>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { cancelJob, getJob, type JobResponse } from "../lib/api";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Progress } from "../components/ui/Progress";
import { Button } from "../components/ui/Button";
import { Checkbox } from "../components/ui/Checkbox";
import { Toast } from "../components/ui/Toast";
import { useToasts } from "../hooks/useToasts";

const getStep = (progress: number): string => {
  if (progress < 10) return "upload";
  if (progress < 35) return "pose";
  if (progress < 50) return "retarget";
  if (progress < 80) return "render";
  if (progress < 100) return "ffmpeg";
  return "done";
};

export function JobPage() {
  const { id = "" } = useParams();
  const [job, setJob] = useState<JobResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const logRef = useRef<HTMLPreElement | null>(null);
  const { toasts, pushToast, removeToast } = useToasts();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const next = await getJob(id);
        setJob(next);
        if (["queued", "running"].includes(next.status)) timer = setTimeout(poll, 1000);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Failed to load job";
        setError(msg);
        pushToast({ type: "error", title: "Status polling failed", message: msg });
      }
    };
    poll();
    return () => clearTimeout(timer);
  }, [id, pushToast]);

  useEffect(() => {
    if (autoScroll && logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [job?.logs, autoScroll]);

  const step = useMemo(() => getStep(job?.progress ?? 0), [job?.progress]);

  const cancel = async () => {
    try {
      await cancelJob(id);
      pushToast({ type: "success", title: "Cancel requested" });
    } catch (e) {
      pushToast({ type: "error", title: "Cancel failed", message: e instanceof Error ? e.message : "Unknown error" });
    }
  };

  if (error) {
    return (
      <main className="space-y-4">
        <Card className="border-red-300/80 dark:border-red-900">
          <h2 className="text-lg font-semibold text-red-700 dark:text-red-300">Unable to load job</h2>
          <p className="mt-2 text-sm">{error}</p>
        </Card>
      </main>
    );
  }

  if (!job) {
    return (
      <main className="space-y-4" aria-busy="true" aria-live="polite">
        <div className="h-12 animate-pulse rounded-2xl bg-slate-200 dark:bg-zinc-800" />
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200 dark:bg-zinc-800" />
        <div className="h-72 animate-pulse rounded-2xl bg-slate-200 dark:bg-zinc-800" />
      </main>
    );
  }

  return (
    <main className="space-y-5">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">Job {id}</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Step: {step}</p>
          </div>
          <Badge className="capitalize">{job.status}</Badge>
        </div>
        <Progress value={job.progress} />
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          {(["upload", "pose", "retarget", "render", "ffmpeg", "done"] as const).map((label) => (
            <span key={label} className={`rounded-full px-2 py-1 ${label === step ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-200" : "bg-slate-100 dark:bg-zinc-800"}`}>
              {label}
            </span>
          ))}
        </div>
        {job.status === "running" ? <Button variant="destructive" onClick={cancel}>Cancel job</Button> : null}
      </Card>

      {(job.status === "error" || job.status === "canceled") && (
        <Card className="space-y-2 border-amber-300/80 dark:border-amber-900">
          <h3 className="font-semibold">Troubleshooting suggestions</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
            <li>Ensure <code>ffmpeg</code> is installed and available in PATH.</li>
            <li>If rendering fails, verify a local Chromium runtime is available for Puppeteer.</li>
            <li>Confirm the pose service is running on <code>http://localhost:8000</code>.</li>
          </ul>
        </Card>
      )}

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold">Log stream</h3>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs">
              <Checkbox checked={autoScroll} onChange={(e) => setAutoScroll(e.target.checked)} />
              Auto-scroll
            </label>
            <Button
              variant="secondary"
              onClick={() => {
                navigator.clipboard.writeText(job.logs.join("\n"));
                pushToast({ type: "success", title: "Logs copied" });
              }}
            >
              Copy logs
            </Button>
          </div>
        </div>
        <pre ref={logRef} className="max-h-80 overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-4 text-xs text-emerald-300 dark:border-zinc-700">
          {job.logs.length > 0 ? job.logs.join("\n") : "No logs yet..."}
        </pre>
      </Card>

      {job.outputUrl ? (
        <Card className="space-y-3">
          <h3 className="text-lg font-semibold">Output preview</h3>
          <video className="w-full rounded-xl border border-slate-200 dark:border-zinc-700" controls src={job.outputUrl} />
          <div className="flex items-center gap-2">
            <a
              href={job.outputUrl}
              download
              className="soft-ring inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:bg-indigo-500"
            >
              Download MP4
            </a>
          </div>
        </Card>
      ) : (
        <Card>
          <p className="text-sm text-slate-600 dark:text-slate-300">Output video will appear here when rendering completes.</p>
        </Card>
      )}

      <div className="fixed right-4 top-20 z-50 flex w-full max-w-sm flex-col gap-3">
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onClose={removeToast} />
        ))}
      </div>
    </main>
  );
}

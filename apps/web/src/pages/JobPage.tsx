import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { cancelJob, getJob, type JobResponse } from "../lib/api";

export function JobPage() {
  const { id = "" } = useParams();
  const [job, setJob] = useState<JobResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const next = await getJob(id);
        setJob(next);
        if (["queued", "running"].includes(next.status)) timer = setTimeout(poll, 1000);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load job");
      }
    };
    poll();
    return () => clearTimeout(timer);
  }, [id]);

  if (error) return <main className="p-8 text-red-300">{error}</main>;
  if (!job) return <main className="p-8">Loading...</main>;

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-8">
      <h1 className="text-2xl font-bold">Job {id}</h1>
      <p>Status: <span className="font-semibold">{job.status}</span></p>
      <div className="h-4 w-full rounded bg-slate-700">
        <div className="h-4 rounded bg-cyan-500" style={{ width: `${job.progress}%` }} />
      </div>
      <p>{job.progress}%</p>
      <div className="rounded border border-slate-700 p-3">
        <h2 className="mb-2 font-semibold">Logs</h2>
        <pre className="max-h-64 overflow-auto whitespace-pre-wrap text-xs">{job.logs.join("\n")}</pre>
      </div>
      {job.status === "running" && <button className="rounded bg-amber-400 px-4 py-2 font-semibold text-slate-900" onClick={() => cancelJob(id)}>Cancel</button>}
      {job.outputUrl && (
        <div className="space-y-2 rounded border border-slate-700 p-3">
          <h2 className="font-semibold">Output Preview</h2>
          <video className="w-full" controls src={job.outputUrl} />
          <a className="inline-block rounded bg-cyan-500 px-4 py-2 font-semibold text-slate-950" href={job.outputUrl} download>Download MP4</a>
        </div>
      )}
    </main>
  );
}

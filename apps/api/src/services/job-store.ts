import type { JobRuntime } from "../types.js";

class JobStore {
  private jobs = new Map<string, JobRuntime>();

  create(job: JobRuntime): JobRuntime {
    this.jobs.set(job.id, job);
    return job;
  }

  get(id: string): JobRuntime | undefined {
    return this.jobs.get(id);
  }

  update(id: string, patch: Partial<JobRuntime>): JobRuntime | undefined {
    const current = this.jobs.get(id);
    if (!current) return undefined;
    const updated = { ...current, ...patch };
    this.jobs.set(id, updated);
    return updated;
  }

  appendLog(id: string, message: string): void {
    const job = this.jobs.get(id);
    if (!job) return;
    job.logs.push(`${new Date().toISOString()} ${message}`);
    this.jobs.set(id, job);
  }
}

export const jobStore = new JobStore();

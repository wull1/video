export interface JobResponse {
  id: string;
  status: "queued" | "running" | "done" | "error" | "canceled";
  progress: number;
  logs: string[];
  outputUrl?: string;
  errorMessage?: string;
}

export const createJob = async (payload: FormData): Promise<{ id: string }> => {
  const response = await fetch("/api/jobs", { method: "POST", body: payload });
  if (!response.ok) throw new Error((await response.json()).error ?? "Failed to start job");
  return response.json();
};

export const getJob = async (id: string): Promise<JobResponse> => {
  const response = await fetch(`/api/jobs/${id}`);
  if (!response.ok) throw new Error("Job not found");
  return response.json();
};

export const cancelJob = async (id: string): Promise<void> => {
  const response = await fetch(`/api/jobs/${id}/cancel`, { method: "POST" });
  if (!response.ok) throw new Error("Failed to cancel job");
};

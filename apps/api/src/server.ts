import express from "express";
import cors from "cors";
import path from "node:path";
import { jobsRouter } from "./routes/jobs.js";
import { ensureDir, jobsRoot } from "./utils/files.js";

const app = express();
const port = Number(process.env.PORT ?? 4000);

await ensureDir(jobsRoot);

app.use(cors());
app.use(express.json({ limit: "5mb" }));
app.use("/api/jobs", jobsRouter);
app.use("/data/jobs", express.static(jobsRoot));

app.get("/health", (_req, res) => res.json({ ok: true }));

app.listen(port, () => {
  console.log(`API server running on http://localhost:${port}`);
  console.log(`Serving job artifacts from ${path.resolve(jobsRoot)}`);
});

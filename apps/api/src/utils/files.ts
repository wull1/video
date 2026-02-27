import path from "node:path";
import fs from "node:fs/promises";

export const rootDir = path.resolve(process.cwd(), "../../");
export const jobsRoot = path.join(rootDir, "data", "jobs");

export const ensureDir = async (dir: string): Promise<void> => {
  await fs.mkdir(dir, { recursive: true });
};

export const extname = (fileName: string): string => path.extname(fileName).toLowerCase();

export const fileExists = async (target: string): Promise<boolean> => {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
};

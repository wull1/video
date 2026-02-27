import type { JobState } from "@amcs/shared";

export interface JobRuntime extends JobState {
  dir: string;
  avatarPath: string;
  videoPath: string;
  posePath?: string;
  outputPath?: string;
  canceled?: boolean;
}

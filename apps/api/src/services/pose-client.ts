import axios from "axios";

const POSE_URL = process.env.POSE_SERVICE_URL ?? "http://127.0.0.1:8000";

export const extractPoseTimeline = async (videoPath: string, fps: number, useOpenPose: boolean): Promise<string> => {
  const response = await axios.post(`${POSE_URL}/pose/extract`, {
    video_path: videoPath,
    fps,
    use_openpose: useOpenPose
  });
  return response.data.pose_path as string;
};

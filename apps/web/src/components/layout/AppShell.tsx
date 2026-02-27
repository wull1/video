import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Badge } from "../ui/Badge";

export function AppShell({ children }: { children: ReactNode }) {
  const [poseStatus, setPoseStatus] = useState<"checking" | "online" | "offline">("checking");

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);

    fetch("http://127.0.0.1:8000/health", { mode: "no-cors", signal: controller.signal })
      .then(() => setPoseStatus("online"))
      .catch(() => setPoseStatus("offline"))
      .finally(() => clearTimeout(timer));

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-white/50 bg-white/50 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-950/50">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 md:px-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Local-first Studio</p>
            <h1 className="text-lg font-bold">Avatar Motion Control Studio</h1>
          </div>
          <Badge
            className={
              poseStatus === "online"
                ? "border-emerald-300 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300"
                : poseStatus === "offline"
                  ? "border-red-300 text-red-700 dark:border-red-900 dark:text-red-300"
                  : ""
            }
            aria-live="polite"
          >
            Pose service: {poseStatus}
          </Badge>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-8 md:py-10">{children}</div>
    </div>
  );
}

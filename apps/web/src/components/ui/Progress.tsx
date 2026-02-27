import { cn } from "../../lib/cn";

interface ProgressProps {
  value: number;
}

export function Progress({ value }: ProgressProps) {
  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800" aria-label="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <div
        className={cn(
          "h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-500 transition-[width] duration-700 ease-out",
          value > 0 && "shadow-[0_0_25px_rgba(99,102,241,0.5)]"
        )}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

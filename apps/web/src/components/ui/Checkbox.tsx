import type { InputHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

export function Checkbox({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="checkbox"
      className={cn(
        "soft-ring h-4 w-4 rounded border-slate-300 text-indigo-600 dark:border-zinc-700 dark:bg-zinc-900",
        className
      )}
      {...props}
    />
  );
}

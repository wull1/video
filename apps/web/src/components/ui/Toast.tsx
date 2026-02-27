import { useEffect } from "react";
import { cn } from "../../lib/cn";

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  type: "success" | "error";
}

export function Toast({ toast, onClose }: { toast: ToastItem; onClose: (id: string) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onClose(toast.id), 3500);
    return () => clearTimeout(timer);
  }, [onClose, toast.id]);

  return (
    <div
      className={cn(
        "glass w-full max-w-sm rounded-xl p-4",
        toast.type === "error" ? "border-red-300/80 dark:border-red-900" : "border-emerald-300/80 dark:border-emerald-900"
      )}
      role="status"
      aria-live="polite"
    >
      <p className="text-sm font-semibold">{toast.title}</p>
      {toast.message && <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{toast.message}</p>}
    </div>
  );
}

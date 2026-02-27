import { useCallback, useState } from "react";
import type { ToastItem } from "../components/ui/Toast";

export function useToasts() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const item: ToastItem = { ...toast, id: crypto.randomUUID() };
    setToasts((prev) => [...prev, item]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, pushToast, removeToast };
}

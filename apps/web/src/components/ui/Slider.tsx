import type { InputHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

export function Slider({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input type="range" className={cn("soft-ring w-full accent-indigo-600", className)} {...props} />;
}

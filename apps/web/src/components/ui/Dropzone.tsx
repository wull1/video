import { useRef, useState } from "react";
import { Button } from "./Button";
import { cn } from "../../lib/cn";

interface DropzoneProps {
  id: string;
  title: string;
  hint: string;
  accept: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
}

const formatSize = (bytes: number): string => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export function Dropzone({ id, title, hint, accept, file, onFileChange }: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <div className="space-y-3">
      <label htmlFor={id} className="text-sm font-semibold">{title}</label>
      <div
        className={cn(
          "rounded-2xl border-2 border-dashed p-5 transition",
          dragging
            ? "border-indigo-500 bg-indigo-50/60 dark:bg-indigo-500/10"
            : "border-slate-300/80 bg-white/50 dark:border-zinc-700 dark:bg-zinc-900/40"
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          onFileChange(e.dataTransfer.files[0] ?? null);
        }}
      >
        <input
          ref={inputRef}
          id={id}
          className="sr-only"
          type="file"
          accept={accept}
          onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
        />
        <p className="text-sm text-slate-600 dark:text-slate-300">Drag and drop a file, or use browse.</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
        {file ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white/80 p-3 text-xs dark:border-zinc-700 dark:bg-zinc-900">
            <p className="font-medium">{file.name}</p>
            <p className="text-slate-500">{formatSize(file.size)}</p>
          </div>
        ) : null}
        <div className="mt-4 flex items-center gap-2">
          <Button type="button" variant="secondary" onClick={() => inputRef.current?.click()}>
            {file ? "Replace file" : "Choose file"}
          </Button>
          {file ? (
            <Button type="button" variant="secondary" onClick={() => onFileChange(null)}>
              Clear
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

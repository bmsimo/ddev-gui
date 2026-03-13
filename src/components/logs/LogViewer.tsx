import { useEffect, useRef } from "react";
import type { LogLine } from "../../types/ddev";

interface LogViewerProps {
  lines: LogLine[];
  follow: boolean;
}

export function LogViewer({ lines, follow }: LogViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (follow && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [lines, follow]);

  return (
    <div
      ref={containerRef}
      className="bg-slate-900 text-slate-100 font-mono text-xs rounded-lg p-4 overflow-auto flex-1 min-h-0"
    >
      {lines.length === 0 ? (
        <p className="text-slate-500">No log output yet. Click "Stream" to start.</p>
      ) : (
        lines.map((line) => (
          <div
            key={line.id}
            className="py-0.5 whitespace-pre-wrap break-all hover:bg-slate-500/50"
            style={{ contentVisibility: "auto", containIntrinsicSize: "18px" }}
          >
            {line.text}
          </div>
        ))
      )}
    </div>
  );
}

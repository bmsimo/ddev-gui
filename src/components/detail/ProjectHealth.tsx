import { useState, useEffect } from "react";
import { AlertTriangle, CheckCircle, RefreshCw } from "lucide-react";
import { Badge } from "../ui/Badge";
import { checkPortConflicts } from "../../services/ddevService";
import type { PortConflict } from "../../types/ddev";

interface ProjectHealthProps {
  projectName: string;
  isRunning: boolean;
}

export function ProjectHealth({ projectName, isRunning }: ProjectHealthProps) {
  const [conflicts, setConflicts] = useState<PortConflict[]>([]);
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState(false);

  const fetchHealth = async () => {
    if (!isRunning) return;
    setLoading(true);
    try {
      const result = await checkPortConflicts(projectName);
      setConflicts(result);
      setChecked(true);
    } catch {
      // non-fatal
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, [projectName, isRunning]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isRunning) return null;

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">Port Health</h3>
        <button
          onClick={fetchHealth}
          disabled={loading}
          className="p-1 rounded hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
          title="Refresh"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {checked && conflicts.length === 0 && (
        <div className="flex items-center gap-1.5 text-xs text-green-600">
          <CheckCircle size={14} />
          No port conflicts detected
        </div>
      )}

      {conflicts.length > 0 && (
        <div className="space-y-1.5">
          {conflicts.map((c) => (
            <div
              key={`${c.port}-${c.service}`}
              className="flex items-center gap-2 text-xs"
            >
              <AlertTriangle size={14} className="text-amber-500 flex-shrink-0" />
              <span className="text-[var(--text-secondary)]">
                Port <span className="font-mono font-medium">{c.port}</span> ({c.service})
              </span>
              <Badge variant="warning">conflict</Badge>
              <span className="text-[var(--text-muted)] truncate">{c.conflictWith}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

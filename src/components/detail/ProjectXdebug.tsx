import { useEffect, useState } from "react";
import { Bug } from "lucide-react";
import type { DdevProjectDetail } from "../../types/ddev";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { setXdebugEnabled } from "../../services/ddevService";
import { toast } from "../ui/Toast";
import { refreshProjects } from "../../hooks/useProjects";

interface ProjectXdebugProps {
  detail: DdevProjectDetail;
  onRefresh: () => Promise<unknown>;
}

export function ProjectXdebug({ detail, onRefresh }: ProjectXdebugProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [enabled, setEnabled] = useState(detail.xdebug_enabled);

  useEffect(() => {
    setEnabled(detail.xdebug_enabled);
  }, [detail.xdebug_enabled]);

  const handleToggle = async () => {
    const nextEnabled = !enabled;
    setIsUpdating(true);
    try {
      await setXdebugEnabled(detail.name, nextEnabled);
      setEnabled(nextEnabled);
      toast("success", `Xdebug ${nextEnabled ? "enabled" : "disabled"}`);

      try {
        await refreshProjects();
        await onRefresh();
      } catch (err) {
        toast(
          "info",
          `Xdebug changed, but refresh failed: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    } catch (err) {
      toast("error", err instanceof Error ? err.message : String(err));
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Bug size={16} className="text-[#00aaef]" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Xdebug</h3>
            <Badge variant={enabled ? "warning" : "neutral"}>
              {enabled ? "Enabled" : "Disabled"}
            </Badge>
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            Runs DDEV's xdebug enable or disable command for this project.
          </p>
        </div>
        <Button
          size="sm"
          variant={enabled ? "secondary" : "primary"}
          onClick={() => void handleToggle()}
          loading={isUpdating}
        >
          {enabled ? "Disable" : "Enable"}
        </Button>
      </div>
    </div>
  );
}

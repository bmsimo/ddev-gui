import type { ProjectStatus } from "../../types/ddev";
import { Badge } from "../ui/Badge";

const statusConfig: Record<
  ProjectStatus,
  { variant: "success" | "danger" | "warning" | "neutral"; label: string }
> = {
  running: { variant: "success", label: "Running" },
  stopped: { variant: "danger", label: "Stopped" },
  paused: { variant: "warning", label: "Paused" },
  unknown: { variant: "neutral", label: "Unknown" },
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const config = statusConfig[status] ?? statusConfig.unknown;
  return (
    <Badge variant={config.variant} dot>
      {config.label}
    </Badge>
  );
}

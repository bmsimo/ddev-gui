import type { ServiceInfo, ServiceResourceStats } from "../../types/ddev";
import { Badge } from "../ui/Badge";

interface ServiceCardProps {
  name: string;
  service: ServiceInfo;
  stats?: ServiceResourceStats;
}

function MetricCell({
  value,
  muted,
}: {
  value?: string;
  muted?: boolean;
}) {
  return (
    <td className={`py-2.5 pr-4 text-xs ${muted ? "text-slate-400" : "text-slate-500"}`}>
      {value || "-"}
    </td>
  );
}

export function ServiceCard({ name, service, stats }: ServiceCardProps) {
  const isHealthy = service.status === "running" || service.status === "healthy";
  const metricsMuted = !isHealthy;

  return (
    <tr className="border-b border-slate-100 last:border-0">
      <td className="py-2.5 pr-4">
        <span className="font-medium text-slate-500 text-sm">{name}</span>
      </td>
      <td className="py-2.5 pr-4">
        <Badge variant={isHealthy ? "success" : "neutral"} dot>
          {service.status || "unknown"}
        </Badge>
      </td>
      <td className="py-2.5 pr-4 text-xs text-slate-500 font-mono truncate max-w-[200px]">
        {service.image}
      </td>
      <td className="py-2.5 text-xs text-slate-500">
        {service.http_ports
          .map((p) => `${p.host_port}:${p.container_port}`)
          .join(", ") || "-"}
      </td>
      <MetricCell value={stats?.cpu} muted={metricsMuted} />
      <MetricCell value={stats?.memoryUsage} muted={metricsMuted} />
      <MetricCell value={stats?.netIo} muted={metricsMuted} />
      <MetricCell value={stats?.blockIo} muted={metricsMuted} />
      <MetricCell value={stats?.pids} muted={metricsMuted} />
    </tr>
  );
}

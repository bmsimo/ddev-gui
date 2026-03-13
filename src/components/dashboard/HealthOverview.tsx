import { useState, useEffect } from "react";
import { RefreshCw, HardDrive } from "lucide-react";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import {
  getDockerHealth,
  getRouterHealth,
  getDiskUsage,
} from "../../services/ddevService";
import type { DockerHealth, RouterHealth, DiskUsage } from "../../types/ddev";

export function HealthOverview() {
  const [docker, setDocker] = useState<DockerHealth | null>(null);
  const [router, setRouter] = useState<RouterHealth | null>(null);
  const [disk, setDisk] = useState<DiskUsage | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchHealth = async () => {
    setLoading(true);
    try {
      const [d, r, du] = await Promise.allSettled([
        getDockerHealth(),
        getRouterHealth(),
        getDiskUsage(),
      ]);
      if (d.status === "fulfilled") setDocker(d.value);
      if (r.status === "fulfilled") setRouter(r.value);
      if (du.status === "fulfilled") setDisk(du.value);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
          <HardDrive size={15} />
          System Health
        </h2>
        <button
          onClick={fetchHealth}
          disabled={loading}
          className="p-1 rounded hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
          title="Refresh"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-[var(--text-secondary)]">Docker</span>
          {docker ? (
            <Badge variant={docker.running ? "success" : "danger"}>
              {docker.running
                ? `v${docker.version} (${docker.containersRunning} containers)`
                : "Not running"}
            </Badge>
          ) : (
            <Badge variant="neutral">...</Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[var(--text-secondary)]">Router</span>
          {router ? (
            <Badge
              variant={
                router.running && router.healthy
                  ? "success"
                  : router.running
                    ? "warning"
                    : "danger"
              }
            >
              {router.running ? router.status : "stopped"}
            </Badge>
          ) : (
            <Badge variant="neutral">...</Badge>
          )}
        </div>

        {disk && disk.images && (
          <div className="flex items-center gap-2">
            <span className="text-[var(--text-secondary)]">Disk</span>
            <span className="text-xs text-[var(--text-muted)]">
              Images: {disk.images} | Volumes: {disk.volumes}
              {disk.reclaimable && ` | Reclaimable: ${disk.reclaimable}`}
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}

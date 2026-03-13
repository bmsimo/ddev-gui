import { useEffect, useMemo, useState } from "react";
import type { ServiceInfo, ServiceResourceStats } from "../../types/ddev";
import { getProjectResourceStats } from "../../services/ddevService";
import { ServiceCard } from "./ServiceCard";

interface ServiceListProps {
  projectName: string;
  services: Record<string, ServiceInfo>;
}

export function ServiceList({ projectName, services }: ServiceListProps) {
  const entries = useMemo(() => Object.entries(services), [services]);
  const runningServices = useMemo(
    () =>
      entries
        .filter(([, service]) =>
          Boolean(service.full_name) && ["running", "healthy"].includes(service.status),
        )
        .map(([serviceName, service]) => ({
          serviceName,
          containerName: service.full_name,
        })),
    [entries],
  );
  const [stats, setStats] = useState<Record<string, ServiceResourceStats>>({});
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    let timeoutId: number | null = null;

    const fetchStats = async () => {
      if (runningServices.length === 0) {
        if (!cancelled) {
          setStats({});
          setError(null);
          setLastUpdated(Date.now());
        }
        return;
      }

      try {
        const result = await getProjectResourceStats(runningServices);
        if (cancelled) return;
        setStats(Object.fromEntries(result.map((row) => [row.serviceName, row])));
        setLastUpdated(Date.now());
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (!cancelled) {
          timeoutId = window.setTimeout(() => {
            void fetchStats();
          }, 5000);
        }
      }
    };

    void fetchStats();

    return () => {
      cancelled = true;
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [projectName, runningServices]);

  if (entries.length === 0) {
    return <p className="text-sm text-slate-500">No services information available.</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
        <span>Resource stats auto-refresh every 5 seconds while this tab is open.</span>
        <span>{lastUpdated ? `Updated ${new Date(lastUpdated).toLocaleTimeString()}` : "Loading metrics..."}</span>
      </div>
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 uppercase tracking-wide">
              <th className="py-2 pr-4">Service</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 pr-4">Image</th>
              <th className="py-2 pr-4">Ports</th>
              <th className="py-2 pr-4">CPU</th>
              <th className="py-2 pr-4">Memory</th>
              <th className="py-2 pr-4">Net I/O</th>
              <th className="py-2 pr-4">Block I/O</th>
              <th className="py-2">PIDs</th>
            </tr>
          </thead>
          <tbody>
            {entries.map(([name, svc]) => (
              <ServiceCard key={name} name={name} service={svc} stats={stats[name]} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

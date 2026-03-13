import { useState, useEffect, useCallback } from "react";
import type { DbInfo } from "../../types/ddev";
import { Copy, ExternalLink, RefreshCw } from "lucide-react";
import { Button } from "../ui/Button";
import { openDatabaseClient, listInstalledAddons } from "../../services/ddevService";
import { toast } from "../ui/Toast";

interface DatabaseInfoProps {
  dbinfo: DbInfo | null;
  databaseType: string;
  projectName: string;
  isRunning: boolean;
}

function CopyableField({ label, value }: { label: string; value: string }) {
  const handleCopy = () => {
    navigator.clipboard.writeText(value).then(
      () => toast("success", `Copied ${label}`),
      () => toast("error", "Copy failed"),
    );
  };
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-xs text-[var(--text-muted)]">{label}</span>
      <div className="flex items-center gap-1.5">
        <span className="text-sm font-mono text-[var(--text-secondary)]">{value}</span>
        <button
          onClick={handleCopy}
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 cursor-pointer"
          title="Copy"
        >
          <Copy size={12} />
        </button>
      </div>
    </div>
  );
}

interface AvailableClients {
  phpmyadmin: boolean;
  adminer: boolean;
}

export function DatabaseInfo({ dbinfo, databaseType, projectName, isRunning }: DatabaseInfoProps) {
  const [loadingClient, setLoadingClient] = useState<string | null>(null);
  const [clients, setClients] = useState<AvailableClients | null>(null);
  const [checkingAddons, setCheckingAddons] = useState(false);

  const checkAvailableClients = useCallback(async () => {
    if (!isRunning) return;
    setCheckingAddons(true);
    try {
      const installed = await listInstalledAddons(projectName);
      const names = installed.map((a) => a.name.toLowerCase());
      setClients({
        phpmyadmin: names.some((n) => n.includes("phpmyadmin")),
        adminer: names.some((n) => n.includes("adminer")),
      });
    } catch {
      // If we can't check, hide all addon-based clients
      setClients({
        phpmyadmin: false,
        adminer: false,
      });
    } finally {
      setCheckingAddons(false);
    }
  }, [projectName, isRunning]);

  useEffect(() => {
    if (isRunning && clients === null) {
      checkAvailableClients();
    }
  }, [isRunning, clients, checkAvailableClients]);

  const handleOpenClient = async (client: string) => {
    setLoadingClient(client);
    try {
      await openDatabaseClient(projectName, client);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      toast("error", `Failed to open ${client}: ${message}`);
    } finally {
      setLoadingClient(null);
    }
  };

  if (!dbinfo) {
    return <p className="text-sm text-[var(--text-muted)]">No database information available.</p>;
  }

  const hasAnyClient = clients && (clients.phpmyadmin || clients.adminer);

  return (
    <div>
      <div className="divide-y divide-[var(--border)]">
        <CopyableField label="Type" value={databaseType || dbinfo.database_type} />
        <CopyableField label="Host" value={dbinfo.host || "db"} />
        <CopyableField label="Port" value={String(dbinfo.port || 3306)} />
        {dbinfo.published_port > 0 && (
          <CopyableField label="External Port" value={String(dbinfo.published_port)} />
        )}
        <CopyableField label="Database" value={dbinfo.dbname || "db"} />
        <CopyableField label="Username" value={dbinfo.username || "db"} />
        <CopyableField label="Password" value={dbinfo.password || "db"} />
      </div>

      {isRunning && clients !== null && (
        <div className="mt-4 pt-4 border-t border-[var(--border)]">
          <div className="flex items-center gap-2">
            {clients.phpmyadmin && (
              <Button
                size="sm"
                variant="primary"
                icon={<ExternalLink size={14} />}
                loading={loadingClient === "phpmyadmin"}
                disabled={loadingClient !== null}
                onClick={() => handleOpenClient("phpmyadmin")}
              >
                phpMyAdmin
              </Button>
            )}
            {clients.adminer && (
              <Button
                size="sm"
                variant="secondary"
                icon={<ExternalLink size={14} />}
                loading={loadingClient === "adminer"}
                disabled={loadingClient !== null}
                onClick={() => handleOpenClient("adminer")}
              >
                Adminer
              </Button>
            )}
            {!hasAnyClient && (
              <p className="text-xs text-[var(--text-muted)]">
                No database clients available. Install the phpMyAdmin or Adminer addon to launch a web client.
              </p>
            )}
            <button
              onClick={checkAvailableClients}
              disabled={checkingAddons}
              className="p-1 rounded hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50 ml-auto"
              title="Refresh available clients"
            >
              <RefreshCw size={14} className={checkingAddons ? "animate-spin" : ""} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

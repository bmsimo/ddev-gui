import { useState, useEffect, useMemo } from "react";
import { Download, Trash2, Search, Star, ExternalLink } from "lucide-react";
import { open } from "@tauri-apps/plugin-shell";
import type { DdevAddon, InstalledAddon } from "../../types/ddev";
import {
  listAvailableAddons,
  listInstalledAddons,
  installAddon,
  removeAddon,
} from "../../services/ddevService";
import { Button } from "../ui/Button";
import { Spinner } from "../ui/Spinner";
import { toast } from "../ui/Toast";
import { Badge } from "../ui/Badge";

interface ProjectAddonsProps {
  projectName: string;
}

export function ProjectAddons({ projectName }: ProjectAddonsProps) {
  const [available, setAvailable] = useState<DdevAddon[]>([]);
  const [installed, setInstalled] = useState<InstalledAddon[]>([]);
  const [loadingAvailable, setLoadingAvailable] = useState(true);
  const [loadingInstalled, setLoadingInstalled] = useState(true);
  const [installing, setInstalling] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"installed" | "available">("installed");

  const busy = installing !== null || removing !== null;

  const fetchInstalled = async () => {
    setLoadingInstalled(true);
    try {
      const result = await listInstalledAddons(projectName);
      setInstalled(result);
    } catch {
      setInstalled([]);
    } finally {
      setLoadingInstalled(false);
    }
  };

  const fetchAvailable = async () => {
    setLoadingAvailable(true);
    try {
      const result = await listAvailableAddons();
      setAvailable(result);
    } catch (err) {
      toast("error", `Failed to fetch addons: ${String(err)}`);
    } finally {
      setLoadingAvailable(false);
    }
  };

  useEffect(() => {
    fetchInstalled();
    fetchAvailable();
  }, [projectName]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleInstall = async (addon: DdevAddon) => {
    const id = `${addon.user}/${addon.repo}`;
    setInstalling(id);
    try {
      await installAddon(projectName, id);
      toast("success", `Installed ${addon.repo}`);
      await fetchInstalled();
    } catch (err) {
      toast("error", String(err));
    } finally {
      setInstalling(null);
    }
  };

  const handleRemove = async (addonName: string) => {
    setRemoving(addonName);
    try {
      await removeAddon(projectName, addonName);
      toast("success", `Removed ${addonName}`);
      await fetchInstalled();
    } catch (err) {
      toast("error", String(err));
    } finally {
      setRemoving(null);
    }
  };

  const installedNames = useMemo(
    () => new Set(installed.map((a) => a.name.toLowerCase())),
    [installed],
  );

  const filtered = useMemo(() => {
    if (!search.trim()) return available;
    const q = search.toLowerCase();
    return available.filter(
      (a) =>
        a.repo.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.user.toLowerCase().includes(q),
    );
  }, [available, search]);

  return (
    <div>
      <div className="flex gap-1 mb-4 border-b border-[var(--border)]">
        {(["installed", "available"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer capitalize
              ${
                tab === t
                  ? "border-[#00aaef] text-[#00aaef]"
                  : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
          >
            {t === "installed"
              ? `Installed${!loadingInstalled ? ` (${installed.length})` : ""}`
              : `Browse${!loadingAvailable ? ` (${available.length})` : ""}`}
          </button>
        ))}
      </div>

      {tab === "installed" && (
        <div>
          {loadingInstalled ? (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          ) : installed.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-4">
              No addons installed.{" "}
              <button
                onClick={() => setTab("available")}
                className="text-[#00aaef] hover:underline cursor-pointer"
              >
                Browse available addons
              </button>
            </p>
          ) : (
            <div className="space-y-2">
              {installed.map((addon) => (
                <div
                  key={addon.name}
                  className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)]"
                >
                  <span className="text-sm font-mono text-[var(--text-primary)]">
                    {addon.name}
                  </span>
                  <Button
                    size="sm"
                    variant="danger"
                    icon={<Trash2 size={13} />}
                    onClick={() => handleRemove(addon.name)}
                    loading={removing === addon.name}
                    disabled={busy}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "available" && (
        <div>
          <div className="relative mb-4">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              placeholder="Search addons..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[#00aaef]/40"
            />
          </div>

          {loadingAvailable ? (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          ) : (
            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {filtered.map((addon) => {
                const id = `${addon.user}/${addon.repo}`;
                const isInstalled = installedNames.has(addon.repo.toLowerCase());
                return (
                  <div
                    key={id}
                    className="p-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                            {addon.repo}
                          </span>
                          <Badge
                            variant={
                              addon.addon_type === "official"
                                ? "success"
                                : "neutral"
                            }
                          >
                            {addon.addon_type}
                          </Badge>
                          {addon.stars > 0 && (
                            <span className="flex items-center gap-0.5 text-xs text-[var(--text-muted)]">
                              <Star size={11} />
                              {addon.stars}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                          {addon.description}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-[var(--text-muted)]">
                            {addon.user}
                          </span>
                          {addon.tag_name && (
                            <span className="text-xs text-[var(--text-muted)]">
                              v{addon.tag_name}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => open(addon.github_url)}
                          className="p-1.5 rounded-lg hover:bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                        >
                          <ExternalLink size={14} />
                        </button>
                        {isInstalled ? (
                          <Badge variant="success">Installed</Badge>
                        ) : (
                          <Button
                            size="sm"
                            variant="primary"
                            icon={<Download size={13} />}
                            onClick={() => handleInstall(addon)}
                            loading={installing === id}
                            disabled={busy}
                          >
                            Install
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {filtered.length === 0 && (
                <p className="text-sm text-[var(--text-muted)] text-center py-4">
                  No addons match your search.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

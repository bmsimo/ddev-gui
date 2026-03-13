import { useCallback, useEffect, useRef, useState } from "react";
import { Copy, ExternalLink, Share2, Square } from "lucide-react";
import type { ShareEvent } from "../../types/ddev";
import { getShareStatus, startShare, stopShare } from "../../services/ddevService";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { toast } from "../ui/Toast";

interface ProjectShareProps {
  projectName: string;
}

const BUILTIN_PROVIDERS = ["ngrok", "cloudflared"] as const;

export function ProjectShare({ projectName }: ProjectShareProps) {
  const [provider, setProvider] = useState<string>("ngrok");
  const [customProvider, setCustomProvider] = useState("");
  const [providerArgs, setProviderArgs] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [lines, setLines] = useState<string[]>([]);
  const [activeProject, setActiveProject] = useState<string | null>(null);
  const outputRef = useRef<HTMLDivElement | null>(null);
  const isMountedRef = useRef(true);
  const streamTokenRef = useRef(0);
  const shouldPollStatus = isRunning || activeProject !== null;

  const selectedProvider = provider === "custom" ? customProvider.trim() : provider;
  const isBusy = isStarting || isStopping;
  const foreignShareActive = activeProject !== null && activeProject !== projectName && isRunning;

  const syncStatus = useCallback(async () => {
    try {
      const status = await getShareStatus();
      if (!isMountedRef.current) return;

      if (!status) {
        setActiveProject(null);
        setIsRunning(false);
        setShareUrl(null);
        return;
      }

      setActiveProject(status.projectName);
      setIsRunning(status.isRunning);
      setShareUrl(status.url ?? null);

      if (BUILTIN_PROVIDERS.includes(status.provider as (typeof BUILTIN_PROVIDERS)[number])) {
        setProvider(status.provider);
      } else {
        setProvider("custom");
        setCustomProvider(status.provider);
      }
    } catch {
      // Ignore transient status sync failures.
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void syncStatus();

    return () => {
      isMountedRef.current = false;
      streamTokenRef.current += 1;
    };
  }, [projectName, syncStatus]);

  useEffect(() => {
    if (!shouldPollStatus) {
      return;
    }

    const interval = window.setInterval(() => {
      void syncStatus();
    }, 3000);

    return () => {
      window.clearInterval(interval);
    };
  }, [shouldPollStatus, syncStatus]);

  useEffect(() => {
    if (!outputRef.current) return;
    outputRef.current.scrollTop = outputRef.current.scrollHeight;
  }, [lines]);

  const appendLine = (line: string) => {
    if (!isMountedRef.current) return;
    setLines((current) => {
      const next = [...current, line];
      return next.slice(-200);
    });
  };

  const handleEvent = (token: number, event: ShareEvent) => {
    if (!isMountedRef.current || streamTokenRef.current !== token) {
      return;
    }

    switch (event.type) {
      case "Line":
        if (event.content) appendLine(event.content);
        setIsStarting(false);
        setIsRunning(true);
        setActiveProject(projectName);
        break;
      case "Url":
        if (event.url) {
          setShareUrl(event.url);
          setIsStarting(false);
          setIsRunning(true);
          setActiveProject(projectName);
        }
        break;
      case "Error":
        appendLine(event.message ?? "Share command failed");
        toast("error", event.message ?? "Share command failed");
        break;
      case "Finished":
        setIsRunning(false);
        setIsStarting(false);
        setIsStopping(false);
        setActiveProject(null);
        setShareUrl(null);
        break;
    }
  };

  const handleStart = async () => {
    if (!selectedProvider) {
      toast("error", "Choose a share provider first");
      return;
    }

    setLines([]);
    setShareUrl(null);
    setIsStarting(true);
    setActiveProject(projectName);
    const token = ++streamTokenRef.current;
    try {
      await startShare(
        projectName,
        selectedProvider,
        providerArgs.trim() || null,
        (event) => handleEvent(token, event),
      );
    } catch (err) {
      if (!isMountedRef.current || streamTokenRef.current !== token) {
        return;
      }
      setIsStarting(false);
      setIsRunning(false);
      setActiveProject(null);
      toast("error", err instanceof Error ? err.message : String(err));
    }
  };

  const handleStop = async () => {
    setIsStopping(true);
    try {
      await stopShare();
      if (!isMountedRef.current) return;
      setIsStopping(false);
      setIsRunning(false);
      setActiveProject(null);
      setShareUrl(null);
      appendLine("Share session stopped.");
    } catch (err) {
      setIsStopping(false);
      toast("error", err instanceof Error ? err.message : String(err));
    }
  };

  const copyUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast("success", "Share URL copied");
    } catch (err) {
      toast("error", err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Share2 size={16} className="text-[#00aaef]" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Share</h3>
            <Badge variant={isRunning ? "success" : "neutral"}>
              {isRunning ? "Active" : "Inactive"}
            </Badge>
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            Start a DDEV tunnel and keep the URL available until you stop the session.
          </p>
        </div>
        {isRunning && activeProject === projectName ? (
          <Button
            size="sm"
            variant="danger"
            icon={<Square size={14} />}
            onClick={() => void handleStop()}
            loading={isStopping}
          >
            Stop Share
          </Button>
        ) : (
          <Button
            size="sm"
            variant="primary"
            icon={<ExternalLink size={14} />}
            onClick={() => void handleStart()}
            loading={isStarting}
            disabled={foreignShareActive || isBusy}
          >
            Start Share
          </Button>
        )}
      </div>

      {foreignShareActive && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400">
          A share session is already active for {activeProject}. Stop it before starting another.
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-[180px_minmax(0,1fr)]">
        <div>
          <label className="block text-xs font-medium uppercase tracking-wide text-[var(--text-muted)] mb-1">
            Provider
          </label>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            disabled={isBusy || isRunning}
            className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[#00aaef]/30"
          >
            <option value="ngrok">ngrok</option>
            <option value="cloudflared">cloudflared</option>
            <option value="custom">Custom</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium uppercase tracking-wide text-[var(--text-muted)] mb-1">
            Provider Args
          </label>
          <input
            type="text"
            value={providerArgs}
            onChange={(e) => setProviderArgs(e.target.value)}
            disabled={isBusy || isRunning}
            placeholder='--basic-auth "user:pass"'
            className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[#00aaef]/30"
          />
        </div>
      </div>

      {provider === "custom" && (
        <div>
          <label className="block text-xs font-medium uppercase tracking-wide text-[var(--text-muted)] mb-1">
            Custom Provider
          </label>
          <input
            type="text"
            value={customProvider}
            onChange={(e) => setCustomProvider(e.target.value)}
            disabled={isBusy || isRunning}
            placeholder="my-custom-provider"
            className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[#00aaef]/30"
          />
        </div>
      )}

      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3">
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
            Tunnel URL
          </span>
          {shareUrl && (
            <Button
              size="sm"
              variant="ghost"
              icon={<Copy size={13} />}
              onClick={() => void copyUrl()}
            >
              Copy
            </Button>
          )}
        </div>
        <p className="text-sm font-mono break-all text-[var(--text-primary)]">
          {shareUrl ?? "Waiting for tunnel URL..."}
        </p>
      </div>

      <div
        ref={outputRef}
        className="max-h-48 overflow-y-auto rounded-lg border border-[var(--border)] bg-slate-950 p-3 font-mono text-xs text-slate-100"
      >
        {lines.length === 0 ? (
          <p className="text-slate-400">Share output will appear here.</p>
        ) : (
          lines.map((line, index) => (
            <div key={`${index}-${line}`} className="whitespace-pre-wrap break-words">
              {line}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

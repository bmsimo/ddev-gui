import { useState, useEffect, useRef, useCallback } from "react";
import { ArrowDownToLine, ArrowUpFromLine, Square, AlertTriangle } from "lucide-react";
import { Button } from "../ui/Button";
import { toast } from "../ui/Toast";
import {
  listProviders,
  pullProvider,
  pushProvider,
  stopProviderSync,
} from "../../services/ddevService";
import type { ProviderSyncEvent } from "../../types/ddev";

interface ProviderSyncProps {
  projectName: string;
  approot: string;
}

export function ProviderSync({ projectName, approot }: ProviderSyncProps) {
  const [providers, setProviders] = useState<string[]>([]);
  const [selectedProvider, setSelectedProvider] = useState("");
  const [syncing, setSyncing] = useState(false);
  const outputBufRef = useRef("");
  const [outputText, setOutputText] = useState("");
  const [confirmPush, setConfirmPush] = useState(false);
  const outputRef = useRef<HTMLPreElement>(null);
  const syncingRef = useRef(false);
  const cancelledRef = useRef(false);

  useEffect(() => {
    syncingRef.current = syncing;
  }, [syncing]);

  useEffect(() => {
    listProviders(approot)
      .then((list) => {
        setProviders(list);
        if (list.length > 0 && !selectedProvider) {
          setSelectedProvider(list[0]);
        }
      })
      .catch(() => {});
  }, [approot]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [outputText]);

  useEffect(
    () => () => {
      if (syncingRef.current) {
        void stopProviderSync();
      }
    },
    [],
  );

  const handleEvent = useCallback((event: ProviderSyncEvent) => {
    if (event.type === "Line" && event.content) {
      outputBufRef.current += (outputBufRef.current ? "\n" : "") + event.content;
      setOutputText(outputBufRef.current);
    } else if (event.type === "Error" && event.message) {
      const line = `ERROR: ${event.message}`;
      outputBufRef.current += (outputBufRef.current ? "\n" : "") + line;
      setOutputText(outputBufRef.current);
      toast("error", event.message);
    } else if (event.type === "Finished") {
      setSyncing(false);
      if (event.success && !cancelledRef.current) {
        toast("success", "Sync completed successfully");
      }
      cancelledRef.current = false;
    }
  }, []);

  const handlePull = async () => {
    if (!selectedProvider) return;
    cancelledRef.current = false;
    setSyncing(true);
    outputBufRef.current = "";
    setOutputText("");
    try {
      await pullProvider(projectName, selectedProvider, handleEvent);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      toast("error", `Pull failed: ${message}`);
      setSyncing(false);
    }
  };

  const handlePush = async () => {
    if (!selectedProvider) return;
    setConfirmPush(false);
    cancelledRef.current = false;
    setSyncing(true);
    outputBufRef.current = "";
    setOutputText("");
    try {
      await pushProvider(projectName, selectedProvider, handleEvent);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      toast("error", `Push failed: ${message}`);
      setSyncing(false);
    }
  };

  const handleCancel = async () => {
    cancelledRef.current = true;
    try {
      await stopProviderSync();
      setSyncing(false);
      outputBufRef.current += (outputBufRef.current ? "\n" : "") + "--- Cancelled ---";
      setOutputText(outputBufRef.current);
    } catch {
      // ignore
    }
  };

  if (providers.length === 0) {
    return (
      <div>
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-2">
          Provider Sync
        </h3>
        <p className="text-xs text-[var(--text-muted)]">
          No providers configured. Add provider YAML files to{" "}
          <span className="font-mono">.ddev/providers/</span> to enable pull/push.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
        Provider Sync
      </h3>

      <div className="flex items-center gap-2 mb-3">
        <select
          value={selectedProvider}
          onChange={(e) => setSelectedProvider(e.target.value)}
          disabled={syncing}
          className="text-sm rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-primary)] px-3 py-1.5"
        >
          {providers.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        {syncing ? (
          <Button size="sm" variant="danger" icon={<Square size={14} />} onClick={handleCancel}>
            Cancel
          </Button>
        ) : (
          <>
            <Button
              size="sm"
              variant="primary"
              icon={<ArrowDownToLine size={14} />}
              onClick={handlePull}
              disabled={!selectedProvider}
            >
              Pull
            </Button>
            {confirmPush ? (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-amber-600 flex items-center gap-1">
                  <AlertTriangle size={12} />
                  Push overwrites remote
                </span>
                <Button size="sm" variant="danger" onClick={handlePush}>
                  Confirm
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmPush(false)}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                icon={<ArrowUpFromLine size={14} />}
                onClick={() => setConfirmPush(true)}
                disabled={!selectedProvider}
              >
                Push
              </Button>
            )}
          </>
        )}
      </div>

      {outputText && (
        <pre
          ref={outputRef}
          className="text-xs font-mono bg-[var(--bg-subtle)] text-[var(--text-secondary)] rounded-lg p-3 max-h-64 overflow-y-auto whitespace-pre-wrap"
        >
          {outputText}
        </pre>
      )}
    </div>
  );
}

import { useState, useEffect, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import { LogViewer } from "../components/logs/LogViewer";
import { LogControls } from "../components/logs/LogControls";
import { useLogs } from "../hooks/useLogs";
import { describeProject } from "../services/ddevService";
import { Card } from "../components/ui/Card";
import type { Page } from "../App";

interface LogsPageProps {
  projectName: string;
  onNavigate: (page: Page) => void;
}

export function LogsPage({ projectName, onNavigate }: LogsPageProps) {
  const [service, setService] = useState("");
  const [follow, setFollow] = useState(true);
  const [services, setServices] = useState<string[]>([]);
  const { lines, isStreaming, error, start, stop, clear } = useLogs(projectName);
  const wasStreamingRef = useRef(false);

  // Fetch available services from the project detail
  useEffect(() => {
    describeProject(projectName)
      .then((detail) => {
        setServices(Object.keys(detail.services));
      })
      .catch(() => {
        // Fallback to common services
        setServices(["web", "db"]);
      });
  }, [projectName]);

  const handleStart = () => {
    start(service || null, follow);
  };

  // When service changes while streaming, restart with the new service
  const handleServiceChange = (nextService: string) => {
    const wasStreaming = isStreaming;
    if (wasStreaming) {
      stop();
    }
    setService(nextService);
    wasStreamingRef.current = wasStreaming;
  };

  // Restart after service change if we were streaming
  useEffect(() => {
    if (wasStreamingRef.current && !isStreaming) {
      wasStreamingRef.current = false;
      // Small delay to allow the previous stream to fully stop
      const timer = setTimeout(() => {
        start(service || null, follow);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [service]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={() =>
            onNavigate({ name: "project-detail", projectName })
          }
          className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Logs: {projectName}
        </h1>
      </div>

      <Card className="flex-1 flex flex-col min-h-0" padding={false}>
        <div className="p-3 border-b border-[var(--border)]">
          <LogControls
            isStreaming={isStreaming}
            follow={follow}
            service={service}
            services={services}
            onServiceChange={handleServiceChange}
            onFollowChange={setFollow}
            onStart={handleStart}
            onStop={stop}
            onClear={clear}
          />
        </div>

        {error && (
          <div className="px-4 py-2 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        <div className="flex-1 p-3 min-h-0 flex flex-col">
          <LogViewer lines={lines} follow={follow} />
        </div>
      </Card>
    </div>
  );
}

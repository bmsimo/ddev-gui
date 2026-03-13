import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowLeft, FileText, Database, Globe, Settings, Server, Code, Terminal, Package } from "lucide-react";
import type { DdevProjectDetail as DetailType } from "../../types/ddev";
import type { Page } from "../../App";
import { describeProject } from "../../services/ddevService";
import { Card } from "../ui/Card";
import { Spinner } from "../ui/Spinner";
import { ProjectStatusBadge } from "../projects/ProjectStatusBadge";
import { ProjectTypeBadge } from "../projects/ProjectTypeBadge";
import { ProjectActions } from "../projects/ProjectActions";
import { ServiceList } from "./ServiceList";
import { UrlList } from "./UrlList";
import { DatabaseInfo } from "./DatabaseInfo";
import { ProjectConfig } from "./ProjectConfig";
import { ConfigEditor } from "./ConfigEditor";
import { ProjectTools } from "./ProjectTools";
import { ProjectAddons } from "./ProjectAddons";
import { useProjectStore } from "../../stores/projectStore";
import { Button } from "../ui/Button";
import { ProjectShare } from "./ProjectShare";
import { ProjectXdebug } from "./ProjectXdebug";
import { ProviderSync } from "./ProviderSync";
import { ProjectHealth } from "./ProjectHealth";
import { useViewModeStore } from "../../stores/viewModeStore";
import { canAccessFeature } from "../../viewMode";

interface ProjectDetailProps {
  projectName: string;
  onNavigate: (page: Page) => void;
}

type Tab = "overview" | "services" | "urls" | "database" | "tools" | "addons" | "config";

const tabs: { id: Tab; label: string; icon: typeof Settings }[] = [
  { id: "overview", label: "Overview", icon: Settings },
  { id: "services", label: "Services", icon: Server },
  { id: "urls", label: "URLs", icon: Globe },
  { id: "database", label: "Database", icon: Database },
  { id: "tools", label: "Tools", icon: Terminal },
  { id: "addons", label: "Addons", icon: Package },
  { id: "config", label: "Config", icon: Code },
];

export function ProjectDetail({ projectName, onNavigate }: ProjectDetailProps) {
  const [detail, setDetail] = useState<DetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const project = useProjectStore((state) =>
    state.projects.find((candidate) => candidate.name === projectName),
  );
  const mode = useViewModeStore((state) => state.mode);
  const canSeeLogs = canAccessFeature(mode, "logs");
  const canSeeServices = canAccessFeature(mode, "services");
  const canSeeXdebug = canAccessFeature(mode, "xdebug");
  const canSeeProviderSync = canAccessFeature(mode, "providerSync");
  const canSeePortHealth = canAccessFeature(mode, "portHealth");
  const visibleTabs = canSeeServices
    ? tabs
    : tabs.filter((tab) => tab.id !== "services");

  const loadDetail = useCallback(async () => {
    const nextDetail = await describeProject(projectName);
    setError(null);
    setDetail(nextDetail);
    return nextDetail;
  }, [projectName]);

  useEffect(() => {
    setLoading(true);
    loadDetail()
      .catch((err) => setError(String(err)))
      .finally(() => setLoading(false));
  }, [projectName]);

  const loadingRef = useRef(false);
  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  // Re-fetch when project status changes (use ref to avoid stale closure over loading)
  useEffect(() => {
    if (project && !loadingRef.current) {
      loadDetail().catch(() => {});
    }
  }, [project?.status, loadDetail]);

  useEffect(() => {
    if (!canSeeServices && activeTab === "services") {
      setActiveTab("overview");
    }
  }, [activeTab, canSeeServices]);

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => onNavigate({ name: "dashboard" })}
          className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">{projectName}</h1>
            {project && <ProjectStatusBadge status={project.status} />}
            {project && <ProjectTypeBadge type={project.project_type} />}
          </div>
        </div>
        {project && (
          <div className="flex items-center gap-2">
            {canSeeLogs && (
              <Button
                size="sm"
                variant="ghost"
                icon={<FileText size={14} />}
                onClick={() => onNavigate({ name: "logs", projectName })}
              >
                Logs
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              icon={<Database size={14} />}
              onClick={() => onNavigate({ name: "database", projectName })}
            >
              Database
            </Button>
            <ProjectActions project={project} />
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Spinner size="lg" />
        </div>
      ) : error ? (
        <Card>
          <p className="text-red-500 text-sm">{error}</p>
        </Card>
      ) : detail ? (
        <>
          <div className="flex gap-1 mb-4 border-b border-[var(--border)]">
            {visibleTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer
                  ${
                    activeTab === tab.id
                      ? "border-[#00aaef] text-[#00aaef]"
                      : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border)]"
                  }`}
              >
                <tab.icon size={15} />
                {tab.label}
              </button>
            ))}
          </div>

          <Card>
            {activeTab === "overview" && (
              <div className="space-y-5">
                <div className={`grid gap-4 ${canSeeXdebug ? "xl:grid-cols-2" : ""}`}>
                  {canSeeXdebug && (
                    <ProjectXdebug detail={detail} onRefresh={loadDetail} />
                  )}
                  <ProjectShare projectName={detail.name} />
                </div>
                {canSeeProviderSync && (
                  <ProviderSync
                    projectName={detail.name}
                    approot={detail.approot}
                  />
                )}
                {canSeePortHealth && (
                  <ProjectHealth
                    projectName={detail.name}
                    isRunning={project?.status === "running"}
                  />
                )}
                <ProjectConfig detail={detail} />
              </div>
            )}
            {activeTab === "services" && canSeeServices && (
              <ServiceList projectName={detail.name} services={detail.services} />
            )}
            {activeTab === "urls" && <UrlList urls={detail.urls} />}
            {activeTab === "database" && (
              <DatabaseInfo
                dbinfo={detail.dbinfo}
                databaseType={detail.database_type}
                projectName={detail.name}
                isRunning={project?.status === "running"}
              />
            )}
            {activeTab === "tools" && <ProjectTools detail={detail} />}
            {activeTab === "addons" && <ProjectAddons projectName={detail.name} />}
            {activeTab === "config" && <ConfigEditor approot={detail.approot} />}
          </Card>
        </>
      ) : null}
    </div>
  );
}

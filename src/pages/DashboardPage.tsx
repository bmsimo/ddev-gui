import { useDeferredValue, useMemo } from "react";
import { FolderOpen } from "lucide-react";
import { Header } from "../components/layout/Header";
import { HealthOverview } from "../components/dashboard/HealthOverview";
import { ProjectCard } from "../components/projects/ProjectCard";
import { ProjectFilter } from "../components/projects/ProjectFilter";
import { BatchActionBar } from "../components/projects/BatchActionBar";
import { EmptyState } from "../components/ui/EmptyState";
import { Spinner } from "../components/ui/Spinner";
import { useProjectStore } from "../stores/projectStore";
import { useViewModeStore } from "../stores/viewModeStore";
import { canAccessFeature } from "../viewMode";
import type { Page } from "../App";

interface DashboardPageProps {
  onNavigate: (page: Page) => void;
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const canSeeSystemHealth = useViewModeStore((state) =>
    canAccessFeature(state.mode, "systemHealth"),
  );
  const isLoading = useProjectStore((state) => state.isLoading);
  const error = useProjectStore((state) => state.error);
  const projects = useProjectStore((state) => state.projects);
  const searchQuery = useProjectStore((state) => state.searchQuery);
  const statusFilter = useProjectStore((state) => state.statusFilter);
  const selectedProjects = useProjectStore((state) => state.selectedProjects);
  const selectAll = useProjectStore((state) => state.selectAll);
  const clearSelection = useProjectStore((state) => state.clearSelection);
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const normalizedQuery = deferredSearchQuery.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      projects.filter((project) => {
        const matchesSearch =
          !normalizedQuery ||
          project.name.toLowerCase().includes(normalizedQuery) ||
          project.project_type.toLowerCase().includes(normalizedQuery);
        const matchesStatus =
          statusFilter === "all" || project.status === statusFilter;
        return matchesSearch && matchesStatus;
      }),
    [projects, normalizedQuery, statusFilter],
  );

  const filteredNames = useMemo(() => filtered.map((p) => p.name), [filtered]);
  const allSelected = filtered.length > 0 && filteredNames.every((n) => selectedProjects.has(n));

  const handleToggleAll = () => {
    if (allSelected) {
      clearSelection();
    } else {
      selectAll(filteredNames);
    }
  };

  return (
    <div>
      <Header title="Dashboard" />
      {canSeeSystemHealth && (
        <div className="mb-4">
          <HealthOverview />
        </div>
      )}
      <div className="flex items-center justify-between mb-4">
        <ProjectFilter />
        {filtered.length > 1 && (
          <label className="flex items-center gap-1.5 text-sm text-[var(--text-secondary)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={handleToggleAll}
              className="rounded accent-[#00aaef] cursor-pointer"
            />
            Select all
          </label>
        )}
      </div>

      <BatchActionBar />

      {selectedProjects.size > 0 && <div className="mb-4" />}

      {isLoading && projects.length === 0 ? (
        <div className="flex items-center justify-center py-24">
          <Spinner size="lg" />
        </div>
      ) : error ? (
        <EmptyState
          icon={<FolderOpen size={48} />}
          title="Could not load projects"
          description={error}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FolderOpen size={48} />}
          title="No projects found"
          description={
            projects.length > 0
              ? "Try adjusting your search or filter"
              : "Create a DDEV project with 'ddev config' to get started"
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((project) => (
            <ProjectCard
              key={project.name}
              project={project}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
}

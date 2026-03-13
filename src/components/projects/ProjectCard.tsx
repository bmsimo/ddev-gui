import { Folder, Link2 } from "lucide-react";
import { Card } from "../ui/Card";
import { ProjectStatusBadge } from "./ProjectStatusBadge";
import { ProjectTypeBadge } from "./ProjectTypeBadge";
import { ProjectActions } from "./ProjectActions";
import { useProjectStore } from "../../stores/projectStore";
import type { DdevProject } from "../../types/ddev";
import type { Page } from "../../App";

interface ProjectCardProps {
  project: DdevProject;
  onNavigate: (page: Page) => void;
}

export function ProjectCard({ project, onNavigate }: ProjectCardProps) {
  const isSelected = useProjectStore((state) => state.selectedProjects.has(project.name));
  const toggleSelected = useProjectStore((state) => state.toggleSelected);

  return (
    <Card className={`transition-colors flex flex-col p-5 gap-3 ${isSelected ? "border-[#00aaef] bg-[#00aaef]/5" : "hover:border-[#00aaef]/50"}`}>
      {/* Top Row: Checkbox, Name and Type */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2 truncate pr-2">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => toggleSelected(project.name)}
            className="rounded shrink-0 accent-[#00aaef] cursor-pointer"
          />
          <button
            className="text-left cursor-pointer group truncate"
            onClick={() =>
              onNavigate({
                name: "project-detail",
                projectName: project.name,
              })
            }
          >
            <h3 className="font-bold text-[var(--text-primary)] text-base group-hover:text-[#00aaef] transition-colors truncate">
              {project.name}
            </h3>
          </button>
        </div>
        <div className="shrink-0 flex items-center">
          <ProjectTypeBadge type={project.project_type} />
        </div>
      </div>

      {/* Status Row */}
      <div className="flex items-center">
        <ProjectStatusBadge status={project.status} />
      </div>

      {/* Info Rows */}
      <div className="space-y-2 mt-1 mb-1 text-sm text-[var(--text-secondary)] flex-1">
        <div className="flex items-center gap-2">
          <Folder size={14} className="shrink-0" />
          <span className="truncate leading-none">{project.shortroot || project.approot}</span>
        </div>
        {project.primary_url && project.status === "running" && (
          <div className="flex items-center gap-2">
            <Link2 size={14} className="shrink-0" />
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                import("@tauri-apps/plugin-shell").then((m) =>
                  m.open(project.primary_url),
                );
              }}
              className="text-[#00aaef] hover:underline truncate leading-none"
            >
              {project.primary_url}
            </a>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="pt-3 mt-auto border-t border-[var(--border)]">
        <ProjectActions project={project} />
      </div>
    </Card>
  );
}

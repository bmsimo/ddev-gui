import { useProjectStore } from "../../stores/projectStore";
import type { ProjectStatus } from "../../types/ddev";

const statusOptions: { value: ProjectStatus | "all"; label: string; dotColor?: string }[] = [
  { value: "all", label: "All" },
  { value: "running", label: "Running", dotColor: "bg-green-500" },
  { value: "stopped", label: "Stopped", dotColor: "bg-red-500" },
  { value: "paused", label: "Paused", dotColor: "bg-yellow-500" },
];

export function ProjectFilter() {
  const statusFilter = useProjectStore((state) => state.statusFilter);
  const setStatusFilter = useProjectStore((state) => state.setStatusFilter);

  return (
    <div className="flex items-center gap-2">
      {statusOptions.map((opt) => {
        const isActive = statusFilter === opt.value;
        return (
          <button
            key={opt.value}
            onClick={() => setStatusFilter(opt.value)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-full transition-colors cursor-pointer border
              ${isActive
                ? "bg-[#00aaef]/10 text-[#00aaef] border-[#00aaef]/20"
                : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              }`}
          >
            {opt.dotColor && (
              <span className={`w-2 h-2 rounded-full ${opt.dotColor}`} />
            )}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

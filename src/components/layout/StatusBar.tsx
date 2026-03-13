import { useProjectStore } from "../../stores/projectStore";
import { ThemeToggle } from "../ui/ThemeToggle";

export function StatusBar() {
  const ddevVersion = useProjectStore((state) => state.ddevVersion);
  const projectCount = useProjectStore((state) => state.projects.length);
  const running = useProjectStore(
    (state) => state.projects.filter((project) => project.status === "running").length,
  );

  return (
    <div className="h-7 bg-[var(--bg-surface)] border-t border-[var(--border)] flex items-center px-4 text-xs text-[var(--text-muted)] gap-3 shrink-0">
      <span>{ddevVersion || "..."}</span>
      <span className="w-px h-3.5 bg-[var(--border)]" />
      <span>
        {projectCount} project{projectCount !== 1 ? "s" : ""}
        {running > 0 && (
          <span className="text-emerald-600 dark:text-emerald-400 ml-1">
            ({running} running)
          </span>
        )}
      </span>
      <span className="flex-1" />
      <ThemeToggle />
    </div>
  );
}

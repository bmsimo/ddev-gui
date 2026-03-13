import { Play, Square, RotateCw, Globe, Terminal } from "lucide-react";
import type { DdevProject } from "../../types/ddev";
import { useProjectActions } from "../../hooks/useProjectActions";
import { useProjectStore } from "../../stores/projectStore";
import { useViewModeStore } from "../../stores/viewModeStore";
import { launchProject, openSsh } from "../../services/ddevService";
import { toast } from "../ui/Toast";
import type { ReactNode } from "react";
import { canAccessFeature } from "../../viewMode";

interface ProjectActionsProps {
  project: DdevProject;
}

function ActionButton({
  icon,
  label,
  onClick,
  loading,
  isActive,
  disabled,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  loading?: boolean;
  isActive?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={loading || disabled}
      className={`flex flex-col items-center justify-center gap-1.5 py-2 px-1 w-full rounded-lg text-xs font-medium transition-colors cursor-pointer
        ${isActive
          ? "text-[#00aaef] hover:bg-[#00aaef]/10"
          : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
        }
        ${loading || disabled ? "opacity-50 pointer-events-none" : ""}`}
    >
      {loading ? (
        <span className="animate-spin h-4 w-4 border-2 border-[#00aaef] border-t-transparent rounded-full shrink-0" />
      ) : (
        <span className="shrink-0">{icon}</span>
      )}
      <span>{label}</span>
    </button>
  );
}

export function ProjectActions({ project }: ProjectActionsProps) {
  const canOpenTerminal = useViewModeStore((state) =>
    canAccessFeature(state.mode, "terminal"),
  );
  const { start, stop, restart } = useProjectActions();
  const currentAction = useProjectStore(
    (state) => state.actionInProgress[project.name],
  );
  const isRunning = project.status === "running";
  const lifecycleBusy = Boolean(currentAction);

  const handleUtilityAction = async (
    fn: () => Promise<unknown>,
    errorPrefix: string,
  ) => {
    try {
      await fn();
    } catch (err) {
      toast("error", `${errorPrefix}: ${String(err)}`);
    }
  };

  return (
    <div className={`grid gap-1 w-full ${canOpenTerminal ? "grid-cols-4" : "grid-cols-3"}`}>
      {isRunning ? (
        <ActionButton
          icon={<Square size={16} />}
          label="Stop"
          loading={currentAction === "stopping"}
          disabled={lifecycleBusy}
          onClick={() => void stop(project.name)}
        />
      ) : (
        <ActionButton
          icon={<Play size={16} />}
          label="Start"
          loading={currentAction === "starting"}
          isActive
          disabled={lifecycleBusy}
          onClick={() => void start(project.name)}
        />
      )}
      <ActionButton
        icon={<RotateCw size={16} />}
        label="Restart"
        loading={currentAction === "restarting"}
        disabled={lifecycleBusy}
        onClick={() => void restart(project.name)}
      />
      {canOpenTerminal && (
        <ActionButton
          icon={<Terminal size={16} />}
          label="Terminal"
          disabled={lifecycleBusy}
          onClick={() =>
            void handleUtilityAction(
              () => openSsh(project.name),
              `Could not open terminal for ${project.name}`,
            )
          }
        />
      )}
      <ActionButton
        icon={<Globe size={16} />}
        label="Browser"
        disabled={lifecycleBusy}
        onClick={() =>
          void handleUtilityAction(
            () => launchProject(project.name),
            `Could not open browser for ${project.name}`,
          )
        }
      />
    </div>
  );
}

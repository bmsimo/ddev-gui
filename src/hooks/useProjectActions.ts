import { useCallback } from "react";
import { useProjectStore } from "../stores/projectStore";
import { useNotificationStore } from "../stores/notificationStore";
import * as ddev from "../services/ddevService";
import { refreshProjects } from "./useProjects";
import { notify } from "../services/notificationService";
import { toast } from "../components/ui/Toast";

const actionToEventKey: Record<string, "start" | "stop" | "restart" | "delete" | "poweroff"> = {
  starting: "start",
  stopping: "stop",
  restarting: "restart",
  deleting: "delete",
  "powering-off": "poweroff",
};

export function useProjectActions() {
  const setActionInProgress = useProjectStore(
    (state) => state.setActionInProgress,
  );
  const clearActionInProgress = useProjectStore(
    (state) => state.clearActionInProgress,
  );

  const runAction = useCallback(
    async (
      projectName: string,
      actionName: string,
      fn: () => Promise<unknown>,
      successMsg: string,
      errorMsg: string,
    ) => {
      setActionInProgress(projectName, actionName);
      try {
        await fn();
        toast("success", successMsg);
        const notifState = useNotificationStore.getState();
        const eventKey = actionToEventKey[actionName];
        if (notifState.enabled && eventKey && notifState.events[eventKey]) {
          void notify("DDEV GUI", successMsg).catch(() => {});
        }

        try {
          await refreshProjects();
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          toast("error", `Action completed, but project refresh failed: ${message}`);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        toast("error", `${errorMsg}: ${message}`);
      } finally {
        clearActionInProgress(projectName);
      }
    },
    [setActionInProgress, clearActionInProgress],
  );

  const start = useCallback(
    (name: string) =>
      runAction(
        name,
        "starting",
        () => ddev.startProject(name),
        `${name} started`,
        `Could not start ${name}`,
      ),
    [runAction],
  );

  const stop = useCallback(
    (name: string) =>
      runAction(
        name,
        "stopping",
        () => ddev.stopProject(name),
        `${name} stopped`,
        `Could not stop ${name}`,
      ),
    [runAction],
  );

  const restart = useCallback(
    (name: string) =>
      runAction(
        name,
        "restarting",
        () => ddev.restartProject(name),
        `${name} restarted`,
        `Could not restart ${name}`,
      ),
    [runAction],
  );

  const remove = useCallback(
    (name: string, omitSnapshot: boolean) =>
      runAction(
        name,
        "deleting",
        () => ddev.deleteProject(name, omitSnapshot),
        `${name} deleted`,
        `Could not delete ${name}`,
      ),
    [runAction],
  );

  const poweroffAll = useCallback(
    () =>
      runAction(
        "__global__",
        "powering-off",
        () => ddev.poweroff(),
        "All projects powered off",
        "Could not power off projects",
      ),
    [runAction],
  );

  return { start, stop, restart, remove, poweroffAll };
}

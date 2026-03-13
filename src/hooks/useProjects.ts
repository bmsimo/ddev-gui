import { useCallback, useEffect } from "react";
import { useProjectStore } from "../stores/projectStore";
import { listProjects } from "../services/ddevService";
import type { DdevProject } from "../types/ddev";

function projectsEqual(a: DdevProject[], b: DdevProject[]) {
  if (a.length !== b.length) {
    return false;
  }

  return a.every((project, index) => {
    const other = b[index];
    return (
      project.name === other.name &&
      project.status === other.status &&
      project.status_desc === other.status_desc &&
      project.project_type === other.project_type &&
      project.approot === other.approot &&
      project.primary_url === other.primary_url &&
      project.httpurl === other.httpurl &&
      project.httpsurl === other.httpsurl &&
      project.mailpit_url === other.mailpit_url &&
      project.router === other.router &&
      project.shortroot === other.shortroot &&
      project.nodejs_version === other.nodejs_version
    );
  });
}

async function loadProjects(force: boolean) {
  const currentState = useProjectStore.getState();
  if (currentState.isLoading) {
    return;
  }

  if (!force && currentState.hasFetchedProjects) {
    return;
  }

  if (force || currentState.projects.length === 0) {
    useProjectStore.setState({ isLoading: true });
  }

  try {
    const projects = await listProjects();
    const latestState = useProjectStore.getState();
    if (
      force ||
      latestState.error !== null ||
      !projectsEqual(latestState.projects, projects) ||
      !latestState.hasFetchedProjects
    ) {
      latestState.setProjects(projects);
    } else if (latestState.isLoading) {
      useProjectStore.setState({ isLoading: false });
    }
  } catch (err) {
    const nextError = err instanceof Error ? err.message : String(err);
    const latestState = useProjectStore.getState();
    if (latestState.error !== nextError || latestState.isLoading) {
      useProjectStore.setState({
        error: nextError,
        isLoading: false,
      });
    }
  }
}

export async function refreshProjects() {
  await loadProjects(true);
}

/**
 * Ensures the project list is loaded once for project-aware pages and then reuses the cache.
 */
export function useProjects(enabled: boolean) {
  const hasFetchedProjects = useProjectStore((state) => state.hasFetchedProjects);

  const ensureProjectsLoaded = useCallback(() => {
    if (!enabled) {
      return;
    }

    void loadProjects(false);
  }, [enabled]);

  useEffect(() => {
    if (!enabled || hasFetchedProjects) {
      return;
    }

    ensureProjectsLoaded();
  }, [enabled, ensureProjectsLoaded, hasFetchedProjects]);
}

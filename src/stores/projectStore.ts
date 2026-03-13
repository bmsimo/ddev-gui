import { create } from "zustand";
import type { DdevProject, ProjectStatus } from "../types/ddev";

interface ProjectStore {
  projects: DdevProject[];
  isLoading: boolean;
  error: string | null;
  hasFetchedProjects: boolean;
  searchQuery: string;
  statusFilter: ProjectStatus | "all";
  actionInProgress: Record<string, string>;
  ddevVersion: string;
  selectedProjects: Set<string>;

  setProjects: (projects: DdevProject[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  invalidateProjects: () => void;
  setSearchQuery: (query: string) => void;
  setStatusFilter: (filter: ProjectStatus | "all") => void;
  setActionInProgress: (projectName: string, action: string) => void;
  clearActionInProgress: (projectName: string) => void;
  setDdevVersion: (version: string) => void;
  toggleSelected: (projectName: string) => void;
  selectAll: (projectNames: string[]) => void;
  clearSelection: () => void;
}

export const useProjectStore = create<ProjectStore>((set) => ({
  projects: [],
  isLoading: false,
  error: null,
  hasFetchedProjects: false,
  searchQuery: "",
  statusFilter: "all",
  actionInProgress: {},
  ddevVersion: "",
  selectedProjects: new Set(),

  setProjects: (projects) => set({ projects, isLoading: false, error: null, hasFetchedProjects: true }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error, isLoading: false }),
  invalidateProjects: () => set({ hasFetchedProjects: false }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setStatusFilter: (statusFilter) => set({ statusFilter }),
  setActionInProgress: (projectName, action) =>
    set((state) => ({
      actionInProgress: { ...state.actionInProgress, [projectName]: action },
    })),
  clearActionInProgress: (projectName) =>
    set((state) => {
      const next = { ...state.actionInProgress };
      delete next[projectName];
      return { actionInProgress: next };
    }),
  setDdevVersion: (ddevVersion) => set({ ddevVersion }),
  toggleSelected: (projectName) =>
    set((state) => {
      const next = new Set(state.selectedProjects);
      if (next.has(projectName)) {
        next.delete(projectName);
      } else {
        next.add(projectName);
      }
      return { selectedProjects: next };
    }),
  selectAll: (projectNames) => set({ selectedProjects: new Set(projectNames) }),
  clearSelection: () => set({ selectedProjects: new Set() }),
}));

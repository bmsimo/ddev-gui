import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ViewMode = "designer" | "frontend" | "backend";

interface ViewModeStore {
  mode: ViewMode | null;
  hasHydrated: boolean;
  setMode: (mode: ViewMode) => void;
  setHasHydrated: (hasHydrated: boolean) => void;
}

type PersistedViewModeStore = Pick<ViewModeStore, "mode">;

function isViewMode(value: unknown): value is ViewMode {
  return value === "designer" || value === "frontend" || value === "backend";
}

export const useViewModeStore = create<ViewModeStore>()(
  persist(
    (set) => ({
      mode: null,
      hasHydrated: false,
      setMode: (mode) => set({ mode }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
    }),
    {
      name: "ddev-gui-view-mode:v1",
      version: 1,
      partialize: (state) => ({
        mode: state.mode,
      }),
      migrate: (persistedState): PersistedViewModeStore => {
        const state = persistedState as Partial<PersistedViewModeStore> | undefined;
        return {
          mode: isViewMode(state?.mode) ? state.mode : null,
        };
      },
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          useViewModeStore.getState().setHasHydrated(true);
        } else {
          state?.setHasHydrated(true);
        }
      },
    },
  ),
);

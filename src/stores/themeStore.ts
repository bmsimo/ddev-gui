import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Theme = "light" | "dark";

interface ThemeStore {
  theme: Theme;
  reducedEffects: boolean;
  toggleTheme: () => void;
  toggleReducedEffects: () => void;
}

type PersistedThemeStore = Pick<ThemeStore, "theme" | "reducedEffects">;

function isLinux() {
  return navigator.userAgent.includes("Linux");
}

function applyPreferences(theme: Theme, reducedEffects: boolean) {
  if (theme === "dark") {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }

  document.documentElement.classList.toggle("platform-linux", isLinux());
  document.documentElement.classList.toggle("reduced-effects", reducedEffects);
}

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set) => ({
      theme: "light",
      reducedEffects: isLinux(),
      toggleTheme: () =>
        set((state) => {
          const next = state.theme === "light" ? "dark" : "light";
          applyPreferences(next, state.reducedEffects);
          return { theme: next };
        }),
      toggleReducedEffects: () =>
        set((state) => {
          const next = !state.reducedEffects;
          applyPreferences(state.theme, next);
          return { reducedEffects: next };
        }),
    }),
    {
      name: "ddev-gui-theme:v1",
      version: 2,
      partialize: (state) => ({
        theme: state.theme,
        reducedEffects: state.reducedEffects,
      }),
      migrate: (persistedState, version): PersistedThemeStore => {
        const state = persistedState as Partial<PersistedThemeStore> | undefined;

        if (version < 2) {
          return {
            theme: state?.theme === "dark" ? "dark" : "light",
            reducedEffects: isLinux(),
          };
        }

        return {
          theme: state?.theme === "dark" ? "dark" : "light",
          reducedEffects:
            typeof state?.reducedEffects === "boolean"
              ? state.reducedEffects
              : isLinux(),
        };
      },
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyPreferences(state.theme, state.reducedEffects);
          return;
        }

        applyPreferences("light", isLinux());
      },
    },
  ),
);

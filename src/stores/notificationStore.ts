import { create } from "zustand";
import { persist } from "zustand/middleware";

interface NotificationEvents {
  start: boolean;
  stop: boolean;
  restart: boolean;
  delete: boolean;
  poweroff: boolean;
}

interface NotificationStore {
  enabled: boolean;
  events: NotificationEvents;
  toggleEnabled: () => void;
  toggleEvent: (event: keyof NotificationEvents) => void;
}

type PersistedNotificationStore = Pick<NotificationStore, "enabled" | "events">;

const defaultEvents: NotificationEvents = {
  start: true,
  stop: true,
  restart: true,
  delete: true,
  poweroff: true,
};

export const useNotificationStore = create<NotificationStore>()(
  persist(
    (set) => ({
      enabled: true,
      events: { ...defaultEvents },
      toggleEnabled: () => set((state) => ({ enabled: !state.enabled })),
      toggleEvent: (event) =>
        set((state) => ({
          events: { ...state.events, [event]: !state.events[event] },
        })),
    }),
    {
      name: "ddev-gui-notifications:v1",
      version: 1,
      partialize: (state) => ({
        enabled: state.enabled,
        events: state.events,
      }),
      migrate: (persistedState): PersistedNotificationStore => {
        const state = persistedState as Partial<PersistedNotificationStore> | undefined;
        return {
          enabled: typeof state?.enabled === "boolean" ? state.enabled : true,
          events: {
            start: state?.events?.start ?? true,
            stop: state?.events?.stop ?? true,
            restart: state?.events?.restart ?? true,
            delete: state?.events?.delete ?? true,
            poweroff: state?.events?.poweroff ?? true,
          },
        };
      },
    },
  ),
);

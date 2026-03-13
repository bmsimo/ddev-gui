import { Moon, Sun, Bell } from "lucide-react";
import { Card } from "../components/ui/Card";
import { useProjectStore } from "../stores/projectStore";
import { useThemeStore } from "../stores/themeStore";
import { useNotificationStore } from "../stores/notificationStore";
import { useViewModeStore } from "../stores/viewModeStore";
import { VIEW_MODE_OPTIONS, getViewModeLabel } from "../viewMode";

const isLinux = navigator.userAgent.includes("Linux");

export function SettingsPage() {
  const ddevVersion = useProjectStore((state) => state.ddevVersion);
  const theme = useThemeStore((state) => state.theme);
  const reducedEffects = useThemeStore((state) => state.reducedEffects);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const toggleReducedEffects = useThemeStore(
    (state) => state.toggleReducedEffects,
  );
  const notifEnabled = useNotificationStore((state) => state.enabled);
  const notifEvents = useNotificationStore((state) => state.events);
  const toggleNotifEnabled = useNotificationStore((state) => state.toggleEnabled);
  const toggleNotifEvent = useNotificationStore((state) => state.toggleEvent);
  const mode = useViewModeStore((state) => state.mode);
  const setMode = useViewModeStore((state) => state.setMode);

  const eventLabels: { key: keyof typeof notifEvents; label: string }[] = [
    { key: "start", label: "Project started" },
    { key: "stop", label: "Project stopped" },
    { key: "restart", label: "Project restarted" },
    { key: "delete", label: "Project deleted" },
    { key: "poweroff", label: "All projects powered off" },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-6">Settings</h1>

      <div className="space-y-5">
        <Card>
          <h2 className="font-semibold text-[var(--text-primary)] mb-4">Appearance</h2>
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Theme</p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Choose between light and dark mode
              </p>
            </div>
            <button
              onClick={toggleTheme}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer
                ${theme === "dark" ? "bg-[#00aaef]" : "bg-slate-200"}`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform
                  ${theme === "dark" ? "translate-x-6" : "translate-x-1"}`}
              />
            </button>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1 flex items-center gap-1.5">
            {theme === "light" ? <Sun size={12} /> : <Moon size={12} />}
            Currently using <strong>{theme}</strong> mode
          </p>

          <div className="flex items-center justify-between py-2 mt-4 border-t border-[var(--border)]">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Reduced effects
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Minimizes shadows and animations. Enabled by default on Linux.
              </p>
            </div>
            <button
              onClick={toggleReducedEffects}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer
                ${reducedEffects ? "bg-[#00aaef]" : "bg-slate-200"}`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform
                  ${reducedEffects ? "translate-x-6" : "translate-x-1"}`}
              />
            </button>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {isLinux
              ? "Linux also keeps dialog blur disabled to avoid compositor jank."
              : "On macOS and Windows, dialog blur remains available."}
          </p>
        </Card>

        <Card>
          <h2 className="font-semibold text-[var(--text-primary)] mb-4">View Mode</h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Current mode: <span className="font-medium text-[var(--text-primary)]">{getViewModeLabel(mode)}</span>
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Backend / Developer mode exposes advanced diagnostics, logs, services,
            terminal access, provider sync, and Xdebug controls.
          </p>

          <div className="mt-4 space-y-2">
            {VIEW_MODE_OPTIONS.map((option) => {
              const isSelected = mode === option.mode;

              return (
                <button
                  key={option.mode}
                  onClick={() => setMode(option.mode)}
                  className={`w-full rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer
                    ${
                      isSelected
                        ? "border-[#00aaef] bg-[#00aaef]/10"
                        : "border-[var(--border)] hover:bg-[var(--bg-subtle)]"
                    }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-[var(--text-primary)]">
                        {option.label}
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {option.description}
                      </p>
                    </div>
                    <span
                      className={`h-3 w-3 rounded-full ${
                        isSelected ? "bg-[#00aaef]" : "bg-slate-300"
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        <Card>
          <h2 className="font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
            <Bell size={16} />
            Notifications
          </h2>
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Enable OS notifications
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Show system notifications for lifecycle actions
              </p>
            </div>
            <button
              onClick={toggleNotifEnabled}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer
                ${notifEnabled ? "bg-[#00aaef]" : "bg-slate-200"}`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform
                  ${notifEnabled ? "translate-x-6" : "translate-x-1"}`}
              />
            </button>
          </div>
          {notifEnabled && (
            <div className="mt-3 pt-3 border-t border-[var(--border)] space-y-1">
              {eventLabels.map(({ key, label }) => (
                <div key={key} className="flex items-center justify-between py-1.5">
                  <span className="text-sm text-[var(--text-secondary)]">{label}</span>
                  <button
                    onClick={() => toggleNotifEvent(key)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer
                      ${notifEvents[key] ? "bg-[#00aaef]" : "bg-slate-200"}`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform
                        ${notifEvents[key] ? "translate-x-4.5" : "translate-x-0.5"}`}
                    />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="font-semibold text-[var(--text-primary)] mb-4">System Information</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-[var(--border)]">
              <span className="text-sm text-[var(--text-secondary)]">DDEV Version</span>
              <span className="text-sm font-mono text-[var(--text-primary)]">
                {ddevVersion || "..."}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[var(--border)]">
              <span className="text-sm text-[var(--text-secondary)]">Application</span>
              <span className="text-sm text-[var(--text-primary)]">DDEV GUI v0.1.5</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

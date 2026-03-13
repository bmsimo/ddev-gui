import type { ViewMode } from "./stores/viewModeStore";

export type AdvancedFeature =
  | "systemHealth"
  | "terminal"
  | "xdebug"
  | "providerSync"
  | "portHealth"
  | "services"
  | "logs";

export interface ViewModeOption {
  mode: ViewMode;
  label: string;
  description: string;
}

export const VIEW_MODE_OPTIONS: ViewModeOption[] = [
  {
    mode: "designer",
    label: "Designer",
    description: "Simplified view focused on projects and shared workflows.",
  },
  {
    mode: "frontend",
    label: "Frontend",
    description: "Simplified view without backend-only diagnostics and tooling.",
  },
  {
    mode: "backend",
    label: "Backend / Developer",
    description:
      "Full view with advanced diagnostics, logs, services, terminal, and sync tools.",
  },
];

export function canAccessFeature(
  mode: ViewMode | null,
  feature: AdvancedFeature,
) {
  if (mode === "backend") return true;
  if (mode === "frontend") {
    // Frontend devs see port health and system health but not advanced backend tools
    return feature === "systemHealth" || feature === "portHealth";
  }
  // designer: simplified view, no advanced features
  return false;
}

export function getViewModeLabel(mode: ViewMode | null) {
  return VIEW_MODE_OPTIONS.find((option) => option.mode === mode)?.label ?? "Not set";
}

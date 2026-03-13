import { Layers, MonitorSmartphone, Wrench } from "lucide-react";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import type { ViewMode } from "../../stores/viewModeStore";
import { VIEW_MODE_OPTIONS } from "../../viewMode";

const MODE_ICONS: Record<ViewMode, typeof Layers> = {
  designer: Layers,
  frontend: MonitorSmartphone,
  backend: Wrench,
};

interface ViewModeChooserProps {
  open: boolean;
  onSelect: (mode: ViewMode) => void;
}

export function ViewModeChooser({ open, onSelect }: ViewModeChooserProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4 py-8">
      <Card className="w-full max-w-4xl p-0 overflow-hidden">
        <div className="border-b border-[var(--border)] px-6 py-5">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">
            Choose your view mode
          </h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            This controls which advanced DDEV features are visible. You can change it
            later in Settings.
          </p>
        </div>

        <div className="grid gap-4 p-6 md:grid-cols-3">
          {VIEW_MODE_OPTIONS.map((option) => {
            const Icon = MODE_ICONS[option.mode];

            return (
              <Card
                key={option.mode}
                className="flex h-full flex-col gap-4 border-[var(--border)]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00aaef]/10 text-[#00aaef]">
                    <Icon size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      {option.label}
                    </h3>
                  </div>
                </div>

                <p className="flex-1 text-sm leading-6 text-[var(--text-secondary)]">
                  {option.description}
                </p>

                <Button
                  variant={option.mode === "backend" ? "primary" : "secondary"}
                  onClick={() => onSelect(option.mode)}
                >
                  Use {option.label}
                </Button>
              </Card>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

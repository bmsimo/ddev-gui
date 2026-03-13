import { startTransition } from "react";
import { Search, PowerOff } from "lucide-react";
import { Button } from "../ui/Button";
import { useProjectStore } from "../../stores/projectStore";
import { useProjectActions } from "../../hooks/useProjectActions";

interface HeaderProps {
  title: string;
}

export function Header({ title }: HeaderProps) {
  const searchQuery = useProjectStore((state) => state.searchQuery);
  const setSearchQuery = useProjectStore((state) => state.setSearchQuery);
  const isPoweringOff = useProjectStore(
    (state) => "__global__" in state.actionInProgress,
  );
  const { poweroffAll } = useProjectActions();

  return (
    <div className="flex items-center justify-between mb-6">
      <h1 className="text-2xl font-bold text-[var(--text-primary)]">{title}</h1>

      <div className="flex-1 max-w-2xl px-8">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="text"
            placeholder="Search projects..."
            value={searchQuery}
            onChange={(e) => {
              const nextQuery = e.target.value;
              startTransition(() => {
                setSearchQuery(nextQuery);
              });
            }}
            className="w-full pl-10 pr-4 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[#00aaef]/30 focus:border-[#00aaef] transition-colors"
          />
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <Button
          variant="danger"
          size="sm"
          icon={<PowerOff size={14} />}
          loading={isPoweringOff}
          onClick={poweroffAll}
        >
          Power Off All
        </Button>
      </div>
    </div>
  );
}

import { Play, Square, Trash2 } from "lucide-react";
import { Button } from "../ui/Button";

interface LogControlsProps {
  isStreaming: boolean;
  follow: boolean;
  service: string;
  services: string[];
  onServiceChange: (service: string) => void;
  onFollowChange: (follow: boolean) => void;
  onStart: () => void;
  onStop: () => void;
  onClear: () => void;
}

export function LogControls({
  isStreaming,
  follow,
  service,
  services,
  onServiceChange,
  onFollowChange,
  onStart,
  onStop,
  onClear,
}: LogControlsProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          onClick={() => onServiceChange("")}
          className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer
            ${
              service === ""
                ? "border-[#00aaef] bg-[#00aaef]/10 text-[#00aaef]"
                : "border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            }`}
        >
          All
        </button>
        {services.map((s) => (
          <button
            key={s}
            onClick={() => onServiceChange(s)}
            className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer
              ${
                service === s
                  ? "border-[#00aaef] bg-[#00aaef]/10 text-[#00aaef]"
                  : "border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <label className="flex items-center gap-1.5 text-sm text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={follow}
            onChange={(e) => onFollowChange(e.target.checked)}
            className="rounded"
          />
          Follow
        </label>

        {isStreaming ? (
          <Button size="sm" variant="danger" icon={<Square size={14} />} onClick={onStop}>
            Stop
          </Button>
        ) : (
          <Button size="sm" variant="primary" icon={<Play size={14} />} onClick={onStart}>
            Stream
          </Button>
        )}

        <Button size="sm" variant="ghost" icon={<Trash2 size={14} />} onClick={onClear}>
          Clear
        </Button>
      </div>
    </div>
  );
}

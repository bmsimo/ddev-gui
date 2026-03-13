import { useState } from "react";
import { Play, Square, RotateCw, X } from "lucide-react";
import { Button } from "../ui/Button";
import { useProjectStore } from "../../stores/projectStore";
import { useProjectActions } from "../../hooks/useProjectActions";
import { toast } from "../ui/Toast";

export function BatchActionBar() {
  const selectedProjects = useProjectStore((state) => state.selectedProjects);
  const clearSelection = useProjectStore((state) => state.clearSelection);
  const { start, stop, restart } = useProjectActions();
  const [running, setRunning] = useState<string | null>(null);

  const count = selectedProjects.size;
  if (count === 0) return null;

  const names = Array.from(selectedProjects);

  const runBatch = async (
    action: "start" | "stop" | "restart",
    fn: (name: string) => Promise<void>,
  ) => {
    setRunning(action);
    const results = await Promise.allSettled(names.map(fn));
    const failed = results.filter((r) => r.status === "rejected").length;
    if (failed > 0) {
      toast("error", `${failed} of ${count} projects failed to ${action}`);
    }
    setRunning(null);
    clearSelection();
  };

  return (
    <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#00aaef]/10 border border-[#00aaef]/20">
      <span className="text-sm font-medium text-[#00aaef]">
        {count} selected
      </span>

      <div className="flex items-center gap-2 ml-auto">
        <Button
          size="sm"
          variant="primary"
          icon={<Play size={13} />}
          onClick={() => runBatch("start", start)}
          loading={running === "start"}
          disabled={running !== null}
        >
          Start
        </Button>
        <Button
          size="sm"
          variant="secondary"
          icon={<Square size={13} />}
          onClick={() => runBatch("stop", stop)}
          loading={running === "stop"}
          disabled={running !== null}
        >
          Stop
        </Button>
        <Button
          size="sm"
          variant="secondary"
          icon={<RotateCw size={13} />}
          onClick={() => runBatch("restart", restart)}
          loading={running === "restart"}
          disabled={running !== null}
        >
          Restart
        </Button>
        <Button
          size="sm"
          variant="ghost"
          icon={<X size={13} />}
          onClick={clearSelection}
          disabled={running !== null}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}

import { useState } from "react";
import { Dialog } from "../ui/Dialog";
import { Button } from "../ui/Button";

interface SnapshotDialogProps {
  open: boolean;
  onClose: () => void;
  onCreate: (name?: string) => void;
  loading: boolean;
}

export function SnapshotDialog({
  open,
  onClose,
  onCreate,
  loading,
}: SnapshotDialogProps) {
  const [name, setName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate(name.trim() || undefined);
    setName("");
  };

  return (
    <Dialog open={open} onClose={onClose} title="Create Snapshot">
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Snapshot name (optional)
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Auto-generated if empty"
            disabled={loading}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00aaef]/30 focus:border-[#00aaef]"
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} type="button" disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" loading={loading}>
            Create
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

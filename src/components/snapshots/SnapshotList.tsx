import { useState, useEffect } from "react";
import { Camera, RotateCw, Trash2 } from "lucide-react";
import {
  listSnapshots,
  createSnapshot,
  restoreSnapshot,
  deleteSnapshot,
} from "../../services/ddevService";
import { Button } from "../ui/Button";
import { Spinner } from "../ui/Spinner";
import { toast } from "../ui/Toast";
import { SnapshotDialog } from "./SnapshotDialog";
import { Dialog } from "../ui/Dialog";

interface SnapshotListProps {
  projectName: string;
}

export function SnapshotList({ projectName }: SnapshotListProps) {
  const [snapshots, setSnapshots] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [restoring, setRestoring] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [showDialog, setShowDialog] = useState(false);
  const busy = loading || creating || restoring !== null || deleting !== null;

  const fetchSnapshots = async () => {
    try {
      setLoading(true);
      const result = await listSnapshots(projectName);
      setSnapshots(result);
    } catch {
      setSnapshots([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSnapshots();
  }, [projectName]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCreate = async (name?: string) => {
    setCreating(true);
    try {
      await createSnapshot(projectName, name);
      toast("success", "Snapshot created");
      await fetchSnapshots();
    } catch (err) {
      toast("error", String(err));
    } finally {
      setCreating(false);
      setShowDialog(false);
    }
  };

  const handleRestore = async (snapshotName: string) => {
    setRestoring(snapshotName);
    try {
      await restoreSnapshot(projectName, snapshotName);
      toast("success", `Restored snapshot: ${snapshotName}`);
    } catch (err) {
      toast("error", String(err));
    } finally {
      setRestoring(null);
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;

    setDeleting(pendingDelete);
    try {
      await deleteSnapshot(projectName, pendingDelete);
      toast("success", `Deleted snapshot: ${pendingDelete}`);
      await fetchSnapshots();
      setPendingDelete(null);
    } catch (err) {
      toast("error", String(err));
    } finally {
      setDeleting(null);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-slate-500">Snapshots</h3>
        <Button
          size="sm"
          variant="primary"
          icon={<Camera size={14} />}
          onClick={() => setShowDialog(true)}
          loading={creating}
          disabled={busy}
        >
          Create Snapshot
        </Button>
      </div>

      {snapshots.length === 0 ? (
        <p className="text-sm text-slate-500">No snapshots yet.</p>
      ) : (
        <div className="space-y-2">
          {snapshots.map((snap) => (
            <div
              key={snap}
              className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100"
            >
              <span className="text-sm font-mono text-slate-700">{snap}</span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<RotateCw size={14} />}
                  onClick={() => handleRestore(snap)}
                  loading={restoring === snap}
                  disabled={busy}
                >
                  Restore
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  icon={<Trash2 size={14} />}
                  onClick={() => setPendingDelete(snap)}
                  disabled={busy}
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <SnapshotDialog
        open={showDialog}
        onClose={() => {
          if (!busy) setShowDialog(false);
        }}
        onCreate={handleCreate}
        loading={creating}
      />

      <Dialog
        open={pendingDelete !== null}
        onClose={() => {
          if (!busy) setPendingDelete(null);
        }}
        title="Delete Snapshot"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--text-secondary)]">
            Delete snapshot{" "}
            <span className="font-mono text-[var(--text-primary)]">
              {pendingDelete}
            </span>
            ? This cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => setPendingDelete(null)}
              type="button"
              disabled={busy}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              type="button"
              icon={<Trash2 size={14} />}
              onClick={handleDelete}
              loading={deleting === pendingDelete}
              disabled={busy || !pendingDelete}
            >
              Delete
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

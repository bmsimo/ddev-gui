import { useState } from "react";
import { Upload, Download } from "lucide-react";
import { Button } from "../ui/Button";
import { exportDb, importDb } from "../../services/ddevService";
import { toast } from "../ui/Toast";

interface DatabasePanelProps {
  projectName: string;
}

export function DatabasePanel({ projectName }: DatabasePanelProps) {
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importPath, setImportPath] = useState("");
  const [exportPath, setExportPath] = useState("");
  const busy = importing || exporting;

  const handleExport = async () => {
    if (!exportPath.trim()) return;
    setExporting(true);
    try {
      await exportDb(projectName, exportPath.trim());
      toast("success", `Database exported to ${exportPath}`);
    } catch (err) {
      toast("error", String(err));
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async () => {
    if (!importPath.trim()) return;
    setImporting(true);
    try {
      await importDb(projectName, importPath.trim());
      toast("success", "Database imported successfully");
    } catch (err) {
      toast("error", String(err));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold text-slate-500 mb-3">Export Database</h3>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={exportPath}
            onChange={(e) => setExportPath(e.target.value)}
            placeholder="/path/to/export.sql.gz"
            disabled={busy}
            className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00aaef]/30"
          />
          <Button
            variant="primary"
            icon={<Download size={14} />}
            onClick={handleExport}
            loading={exporting}
            disabled={busy || !exportPath.trim()}
          >
            Export
          </Button>
        </div>
      </div>

      <div>
        <h3 className="font-semibold text-slate-500 mb-3">Import Database</h3>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={importPath}
            onChange={(e) => setImportPath(e.target.value)}
            placeholder="/path/to/import.sql.gz"
            disabled={busy}
            className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00aaef]/30"
          />
          <Button
            variant="danger"
            icon={<Upload size={14} />}
            onClick={handleImport}
            loading={importing}
            disabled={busy || !importPath.trim()}
          >
            Import
          </Button>
        </div>
        <p className="text-xs text-slate-500 mt-1.5">
          Warning: This will overwrite the current database.
        </p>
      </div>
    </div>
  );
}

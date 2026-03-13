import { ArrowLeft } from "lucide-react";
import { Card } from "../components/ui/Card";
import { SnapshotList } from "../components/snapshots/SnapshotList";
import { DatabasePanel } from "../components/database/DatabasePanel";
import type { Page } from "../App";

interface DatabasePageProps {
  projectName: string;
  onNavigate: (page: Page) => void;
}

export function DatabasePage({ projectName, onNavigate }: DatabasePageProps) {
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() =>
            onNavigate({ name: "project-detail", projectName })
          }
          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-slate-900">
          Database: {projectName}
        </h1>
      </div>

      <div className="space-y-6">
        <Card>
          <SnapshotList projectName={projectName} />
        </Card>
        <Card>
          <DatabasePanel projectName={projectName} />
        </Card>
      </div>
    </div>
  );
}

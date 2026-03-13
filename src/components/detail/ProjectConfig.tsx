import type { DdevProjectDetail } from "../../types/ddev";

interface ProjectConfigProps {
  detail: DdevProjectDetail;
}

function ConfigRow({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
      <span className="text-xs text-slate-500">{label}</span>
      <span className="text-sm text-slate-500">{value}</span>
    </div>
  );
}

export function ProjectConfig({ detail }: ProjectConfigProps) {
  return (
    <div>
      <ConfigRow label="PHP Version" value={detail.php_version} />
      <ConfigRow label="Webserver" value={detail.webserver_type} />
      <ConfigRow label="Node.js" value={detail.nodejs_version} />
      <ConfigRow label="Database" value={detail.database_type} />
      <ConfigRow label="Router" value={detail.router} />
      <ConfigRow label="Project Root" value={detail.approot} />
    </div>
  );
}

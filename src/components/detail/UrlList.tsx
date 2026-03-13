import { ExternalLink } from "lucide-react";

interface UrlListProps {
  urls: string[];
}

export function UrlList({ urls }: UrlListProps) {
  if (urls.length === 0) {
    return <p className="text-sm text-slate-500">No URLs available (project may be stopped).</p>;
  }

  return (
    <div className="space-y-1.5">
      {urls.map((url) => (
        <a
          key={url}
          href="#"
          onClick={(e) => {
            e.preventDefault();
            import("@tauri-apps/plugin-shell").then((m) => m.open(url));
          }}
          className="flex items-center gap-2 text-sm text-[#00aaef] hover:text-[#0088cc] hover:underline"
        >
          <ExternalLink size={14} />
          {url}
        </a>
      ))}
    </div>
  );
}

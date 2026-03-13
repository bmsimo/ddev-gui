import type { Page } from "../../App";
import { LayoutDashboard, Settings, FolderPlus } from "lucide-react";

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
}

const navItems = [
  { name: "dashboard" as const, label: "Dashboard", icon: LayoutDashboard },
  { name: "create-project" as const, label: "New Project", icon: FolderPlus },
  { name: "settings" as const, label: "Settings", icon: Settings },
];

export function Sidebar({ currentPage, onNavigate }: SidebarProps) {
  return (
    <aside className="w-56 bg-[var(--bg-surface)] border-r border-[var(--border)] flex flex-col shrink-0">
      <div className="h-14 flex items-center px-5 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#00aaef] flex items-center justify-center">
            <span className="text-white text-xs font-bold">D</span>
          </div>
          <span className="font-semibold text-[var(--text-primary)] text-sm">DDEV GUI</span>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-0.5">
        {navItems.map((item) => {
          const isActive = currentPage.name === item.name;
          return (
            <button
              key={item.name}
              onClick={() => onNavigate({ name: item.name })}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer
                ${
                  isActive
                    ? "bg-[#00aaef]/10 text-[#00aaef]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                }`}
            >
              <item.icon size={18} />
              {item.label}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

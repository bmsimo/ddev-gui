import type { ReactNode } from "react";
import type { Page } from "../../App";
import { Sidebar } from "./Sidebar";
import { StatusBar } from "./StatusBar";
import { ToastContainer } from "../ui/Toast";

interface AppLayoutProps {
  children: ReactNode;
  currentPage: Page;
  onNavigate: (page: Page) => void;
}

export function AppLayout({ children, currentPage, onNavigate }: AppLayoutProps) {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--bg-app)]">
      <Sidebar currentPage={currentPage} onNavigate={onNavigate} />
      <div className="flex flex-col flex-1 min-w-0">
        <main className="flex-1 overflow-auto p-6 text-[var(--text-primary)]">
          {children}
        </main>
        <StatusBar />
      </div>
      <ToastContainer />
    </div>
  );
}

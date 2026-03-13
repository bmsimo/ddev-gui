import { useState, useEffect } from "react";
import { AppLayout } from "./components/layout/AppLayout";
import { DashboardPage } from "./pages/DashboardPage";
import { ProjectDetailPage } from "./pages/ProjectDetailPage";
import { LogsPage } from "./pages/LogsPage";
import { DatabasePage } from "./pages/DatabasePage";
import { SettingsPage } from "./pages/SettingsPage";
import { CreateProjectPage } from "./pages/CreateProjectPage";
import { useProjects } from "./hooks/useProjects";
import { useProjectStore } from "./stores/projectStore";
import { useViewModeStore } from "./stores/viewModeStore";
import { getDdevVersion } from "./services/ddevService";
import { canAccessFeature } from "./viewMode";
import { ViewModeChooser } from "./components/view-mode/ViewModeChooser";
import { Spinner } from "./components/ui/Spinner";

export type Page =
  | { name: "dashboard" }
  | { name: "create-project" }
  | { name: "project-detail"; projectName: string }
  | { name: "logs"; projectName: string }
  | { name: "database"; projectName: string }
  | { name: "settings" };

const PAGES_NEEDING_PROJECTS: Page["name"][] = [
  "dashboard",
  "project-detail",
  "logs",
  "database",
];

function App() {
  const [page, setPage] = useState<Page>({ name: "dashboard" });
  const mode = useViewModeStore((state) => state.mode);
  const hasHydrated = useViewModeStore((state) => state.hasHydrated);
  const setMode = useViewModeStore((state) => state.setMode);

  // Fetch DDEV version once on startup
  useEffect(() => {
    getDdevVersion()
      .then((v) => useProjectStore.setState({ ddevVersion: v }))
      .catch(() => useProjectStore.setState({ ddevVersion: "Not found" }));
  }, []);

  // Load the project list lazily for pages that need it, then reuse the cache
  useProjects(PAGES_NEEDING_PROJECTS.includes(page.name));

  useEffect(() => {
    if (!canAccessFeature(mode, "logs")) {
      setPage((currentPage) =>
        currentPage.name === "logs"
          ? { name: "project-detail", projectName: currentPage.projectName }
          : currentPage,
      );
    }
  }, [mode]);

  if (!hasHydrated) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[var(--bg-app)]">
        <Spinner size="lg" />
      </div>
    );
  }

  const renderPage = () => {
    switch (page.name) {
      case "dashboard":
        return <DashboardPage onNavigate={setPage} />;
      case "create-project":
        return <CreateProjectPage onNavigate={setPage} />;
      case "project-detail":
        return (
          <ProjectDetailPage
            projectName={page.projectName}
            onNavigate={setPage}
          />
        );
      case "logs":
        return canAccessFeature(mode, "logs") ? (
          <LogsPage projectName={page.projectName} onNavigate={setPage} />
        ) : (
          <ProjectDetailPage
            projectName={page.projectName}
            onNavigate={setPage}
          />
        );
      case "database":
        return (
          <DatabasePage projectName={page.projectName} onNavigate={setPage} />
        );
      case "settings":
        return <SettingsPage />;
    }
  };

  return (
    <>
      <AppLayout currentPage={page} onNavigate={setPage}>
        {renderPage()}
      </AppLayout>
      <ViewModeChooser open={mode === null} onSelect={setMode} />
    </>
  );
}

export default App;

import { ProjectDetail } from "../components/detail/ProjectDetail";
import type { Page } from "../App";

interface ProjectDetailPageProps {
  projectName: string;
  onNavigate: (page: Page) => void;
}

export function ProjectDetailPage({
  projectName,
  onNavigate,
}: ProjectDetailPageProps) {
  return <ProjectDetail projectName={projectName} onNavigate={onNavigate} />;
}

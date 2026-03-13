import { CreateProjectWizard } from "../components/wizard/CreateProjectWizard";
import type { Page } from "../App";

interface CreateProjectPageProps {
  onNavigate: (page: Page) => void;
}

export function CreateProjectPage({ onNavigate }: CreateProjectPageProps) {
  return <CreateProjectWizard onNavigate={onNavigate} />;
}

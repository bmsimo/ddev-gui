import { useState } from "react";
import { FolderOpen, ChevronRight, ChevronLeft, Check } from "lucide-react";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { pickDirectory, createProject } from "../../services/ddevService";
import { refreshProjects } from "../../hooks/useProjects";
import { toast } from "../ui/Toast";
import { notify } from "../../services/notificationService";
import type { Page } from "../../App";

interface CreateProjectWizardProps {
  onNavigate: (page: Page) => void;
}

const PROJECT_TYPES = [
  { value: "php", label: "PHP" },
  { value: "wordpress", label: "WordPress" },
  { value: "drupal", label: "Drupal" },
  { value: "laravel", label: "Laravel" },
  { value: "magento2", label: "Magento 2" },
  { value: "typo3", label: "TYPO3" },
  { value: "shopware6", label: "Shopware 6" },
  { value: "craftcms", label: "Craft CMS" },
  { value: "backdrop", label: "Backdrop" },
];

const PHP_VERSIONS = ["8.4", "8.3", "8.2", "8.1", "8.0", "7.4"];

const DATABASES = [
  { value: "mariadb:10.11", label: "MariaDB 10.11 (LTS)" },
  { value: "mariadb:10.6", label: "MariaDB 10.6" },
  { value: "mysql:8.0", label: "MySQL 8.0" },
  { value: "mysql:5.7", label: "MySQL 5.7" },
  { value: "postgres:16", label: "PostgreSQL 16" },
  { value: "postgres:14", label: "PostgreSQL 14" },
];

type Step = 1 | 2 | 3;

interface FormState {
  dir: string;
  projectName: string;
  projectType: string;
  phpVersion: string;
  database: string;
  docroot: string;
}

const defaults: FormState = {
  dir: "",
  projectName: "",
  projectType: "php",
  phpVersion: "8.3",
  database: "mariadb:10.11",
  docroot: "",
};

function StepIndicator({ current }: { current: Step }) {
  const steps = ["Directory", "Configuration", "Review"];
  return (
    <div className="flex items-center gap-0 mb-8">
      {steps.map((label, i) => {
        const n = (i + 1) as Step;
        const done = current > n;
        const active = current === n;
        return (
          <div key={n} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold
                  ${done ? "bg-emerald-500 text-white" : active ? "bg-[#00aaef] text-white" : "bg-[var(--bg-subtle)] text-[var(--text-muted)]"}`}
              >
                {done ? <Check size={14} /> : n}
              </div>
              <span className={`text-xs mt-1 ${active ? "text-[#00aaef] font-medium" : "text-[var(--text-muted)]"}`}>
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`w-16 h-px mx-2 mb-4 ${current > n ? "bg-emerald-400" : "bg-[var(--border)]"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
      {children}
    </label>
  );
}

const inputCls =
  "w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm bg-[var(--bg-surface)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[#00aaef]/30 focus:border-[#00aaef]";

const selectCls =
  "w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm bg-[var(--bg-surface)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[#00aaef]/30 focus:border-[#00aaef]";

export function CreateProjectWizard({ onNavigate }: CreateProjectWizardProps) {
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormState>(defaults);
  const [creating, setCreating] = useState(false);
  const [picking, setPicking] = useState(false);

  const set = (key: keyof FormState, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handlePickDir = async () => {
    setPicking(true);
    try {
      const dir = await pickDirectory();
      if (dir) {
        set("dir", dir);
        // Auto-fill project name from folder name
        const parts = dir.replace(/\\/g, "/").split("/");
        const folderName = parts[parts.length - 1] ?? "";
        if (!form.projectName && folderName) {
          set("projectName", folderName);
        }
      }
    } catch {
      toast("error", "Could not open directory picker");
    } finally {
      setPicking(false);
    }
  };

  const canProceed = () => {
    if (step === 1) return form.dir.trim().length > 0;
    return true;
  };

  const handleCreate = async () => {
    setCreating(true);
    try {
      await createProject({
        dir: form.dir,
        projectName: form.projectName,
        projectType: form.projectType,
        phpVersion: form.phpVersion,
        database: form.database,
        docroot: form.docroot,
      });
      await refreshProjects();
      await notify("DDEV GUI", `Project "${form.projectName || form.dir}" configured`);
      toast("success", "Project created! You can now start it from the dashboard.");
      onNavigate({ name: "dashboard" });
    } catch (err) {
      toast("error", String(err));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-2">New DDEV Project</h1>
      <p className="text-sm text-[var(--text-secondary)] mb-8">
        Configure a DDEV project in an existing directory.
      </p>

      <StepIndicator current={step} />

      <Card>
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <FieldLabel>Project directory</FieldLabel>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.dir}
                  onChange={(e) => set("dir", e.target.value)}
                  placeholder="/path/to/your/project"
                  className={inputCls}
                />
                <Button
                  variant="secondary"
                  icon={<FolderOpen size={14} />}
                  onClick={handlePickDir}
                  loading={picking}
                  className="shrink-0"
                >
                  Browse
                </Button>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1.5">
                The directory where your project files live (must exist).
              </p>
            </div>

            <div>
              <FieldLabel>Project name</FieldLabel>
              <input
                type="text"
                value={form.projectName}
                onChange={(e) => set("projectName", e.target.value)}
                placeholder="my-project (defaults to directory name)"
                className={inputCls}
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <FieldLabel>Project type</FieldLabel>
              <select
                value={form.projectType}
                onChange={(e) => set("projectType", e.target.value)}
                className={selectCls}
              >
                {PROJECT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <FieldLabel>PHP version</FieldLabel>
              <select
                value={form.phpVersion}
                onChange={(e) => set("phpVersion", e.target.value)}
                className={selectCls}
              >
                {PHP_VERSIONS.map((v) => (
                  <option key={v} value={v}>
                    PHP {v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <FieldLabel>Database</FieldLabel>
              <select
                value={form.database}
                onChange={(e) => set("database", e.target.value)}
                className={selectCls}
              >
                {DATABASES.map((db) => (
                  <option key={db.value} value={db.value}>
                    {db.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <FieldLabel>Document root (optional)</FieldLabel>
              <input
                type="text"
                value={form.docroot}
                onChange={(e) => set("docroot", e.target.value)}
                placeholder="web, public, docroot, ... (leave blank for project root)"
                className={inputCls}
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h3 className="font-semibold text-[var(--text-primary)] mb-4">Review configuration</h3>
            <dl className="divide-y divide-[var(--border)]">
              {[
                ["Directory", form.dir],
                ["Project name", form.projectName || "(from directory)"],
                ["Type", PROJECT_TYPES.find((t) => t.value === form.projectType)?.label ?? form.projectType],
                ["PHP", `PHP ${form.phpVersion}`],
                ["Database", DATABASES.find((d) => d.value === form.database)?.label ?? form.database],
                ...(form.docroot ? [["Docroot", form.docroot]] : []),
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between py-2.5 text-sm">
                  <dt className="text-[var(--text-secondary)]">{label}</dt>
                  <dd className="font-medium text-[var(--text-primary)] font-mono">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-[var(--text-muted)] mt-4">
              This will run <code className="font-mono bg-[var(--bg-subtle)] px-1 rounded">ddev config</code> in the
              selected directory. You can start the project from the dashboard afterwards.
            </p>
          </div>
        )}
      </Card>

      <div className="flex justify-between mt-4">
        <Button
          variant="ghost"
          icon={<ChevronLeft size={16} />}
          onClick={() => (step > 1 ? setStep((s) => (s - 1) as Step) : onNavigate({ name: "dashboard" }))}
        >
          {step === 1 ? "Cancel" : "Back"}
        </Button>

        {step < 3 ? (
          <Button
            variant="primary"
            icon={<ChevronRight size={16} />}
            disabled={!canProceed()}
            onClick={() => setStep((s) => (s + 1) as Step)}
          >
            Next
          </Button>
        ) : (
          <Button
            variant="primary"
            icon={<Check size={16} />}
            loading={creating}
            onClick={handleCreate}
          >
            Create Project
          </Button>
        )}
      </div>
    </div>
  );
}

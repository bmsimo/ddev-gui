import { useEffect, useState, useCallback } from "react";
import { Terminal, RefreshCw } from "lucide-react";
import type { DdevProjectDetail, ProjectTool, ToolCommandResult, CustomCommand } from "../../types/ddev";
import { runProjectTool, execCommand, listCustomCommands, runCustomCommand } from "../../services/ddevService";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { toast } from "../ui/Toast";

interface ProjectToolsProps {
  detail: DdevProjectDetail;
}

interface ToolConfig {
  label: string;
  description: string;
  placeholder: string;
  presets: { label: string; command: string }[];
}

const TOOL_CONFIGS: Record<ProjectTool, ToolConfig> = {
  drush: {
    label: "Drush",
    description: "Drupal CLI commands through DDEV's Drush wrapper.",
    placeholder: "status",
    presets: [
      { label: "Status", command: "status" },
      { label: "Cache Rebuild", command: "cache:rebuild" },
      { label: "Updatedb", command: "updatedb -y" },
    ],
  },
  wp: {
    label: "WP-CLI",
    description: "WordPress CLI commands through DDEV's WP-CLI wrapper.",
    placeholder: "core version",
    presets: [
      { label: "Core Version", command: "core version" },
      { label: "Plugin List", command: "plugin list" },
      { label: "Cache Flush", command: "cache flush" },
    ],
  },
  artisan: {
    label: "Artisan",
    description: "Laravel Artisan commands through DDEV's Artisan wrapper.",
    placeholder: "about",
    presets: [
      { label: "About", command: "about" },
      { label: "Migrate Status", command: "migrate:status" },
      { label: "Optimize Clear", command: "optimize:clear" },
    ],
  },
};

const EXEC_PRESETS = [
  { label: "PHP Version", command: "php -v" },
  { label: "Node Version", command: "node -v" },
  { label: "Disk Usage", command: "df -h /var/www/html" },
  { label: "List Files", command: "ls -la" },
];

type ActiveMode = ProjectTool | "exec" | "custom";

function availableToolsForProject(projectType: string): ProjectTool[] {
  const normalizedType = projectType.toLowerCase();

  if (normalizedType.startsWith("drupal") || normalizedType === "backdrop") {
    return ["drush"];
  }
  if (normalizedType === "wordpress") {
    return ["wp"];
  }
  if (normalizedType === "laravel") {
    return ["artisan"];
  }

  return [];
}

function preferredTool(projectType: string): ActiveMode {
  return availableToolsForProject(projectType)[0] ?? "exec";
}

export function ProjectTools({ detail }: ProjectToolsProps) {
  const availableTools = availableToolsForProject(detail.project_type);
  const preferred = preferredTool(detail.project_type);
  const [activeMode, setActiveMode] = useState<ActiveMode>(preferred);
  const [command, setCommand] = useState("");
  const [service, setService] = useState("web");
  const [result, setResult] = useState<ToolCommandResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [runningAction, setRunningAction] = useState<string | null>(null);
  const [customCommands, setCustomCommands] = useState<CustomCommand[] | null>(null);
  const [loadingCustom, setLoadingCustom] = useState(false);

  const serviceNames = Object.keys(detail.services);

  const fetchCustomCommands = useCallback(async () => {
    setLoadingCustom(true);
    try {
      const cmds = await listCustomCommands(detail.approot);
      setCustomCommands(cmds);
    } catch {
      setCustomCommands([]);
    } finally {
      setLoadingCustom(false);
    }
  }, [detail.approot]);

  useEffect(() => {
    if (customCommands === null) {
      fetchCustomCommands();
    }
  }, [customCommands, fetchCustomCommands]);

  useEffect(() => {
    setActiveMode(preferred);
    setCommand("");
    setService("web");
    setResult(null);
    setError(null);
    setRunningAction(null);
    setCustomCommands(null);
    setSelectedCustomCmd("");
  }, [detail.name, preferred]);

  const isExec = activeMode === "exec";
  const isCustom = activeMode === "custom";

  const executeExec = async (cmd: string, actionKey: string) => {
    setIsRunning(true);
    setError(null);
    setRunningAction(actionKey);
    try {
      const nextResult = await execCommand(detail.approot, cmd, service);
      setResult(nextResult);
      toast("success", "Command completed");
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setResult(null);
      setError(message);
      toast("error", message);
    } finally {
      setIsRunning(false);
      setRunningAction(null);
    }
  };

  const executeTool = async (cmd: string, actionKey: string) => {
    setIsRunning(true);
    setError(null);
    setRunningAction(actionKey);
    try {
      const nextResult = await runProjectTool(detail.approot, activeMode as ProjectTool, cmd);
      setResult(nextResult);
      toast("success", `${TOOL_CONFIGS[activeMode as ProjectTool].label} command completed`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setResult(null);
      setError(message);
      toast("error", message);
    } finally {
      setIsRunning(false);
      setRunningAction(null);
    }
  };

  const executeCustom = async (cmdName: string, args: string, actionKey: string) => {
    setIsRunning(true);
    setError(null);
    setRunningAction(actionKey);
    try {
      const nextResult = await runCustomCommand(detail.approot, cmdName, args);
      setResult(nextResult);
      toast("success", `${cmdName} completed`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setResult(null);
      setError(message);
      toast("error", message);
    } finally {
      setIsRunning(false);
      setRunningAction(null);
    }
  };

  const hasCustomCommands = customCommands !== null && customCommands.length > 0;
  const allModes: ActiveMode[] = [
    ...availableTools,
    "exec",
    ...(hasCustomCommands ? (["custom"] as const) : []),
  ];
  const modeLabel = (m: ActiveMode) => {
    if (m === "exec") return "Exec";
    if (m === "custom") return "Custom";
    return TOOL_CONFIGS[m].label;
  };

  const handleRun = (cmd: string, actionKey: string) => {
    if (isExec) {
      void executeExec(cmd, actionKey);
    } else if (isCustom) {
      // In custom mode, command input is "args" for the selected custom command
      // handled separately via handleRunCustom
    } else {
      void executeTool(cmd, actionKey);
    }
  };

  // For custom mode: state to track which custom command is selected
  const [selectedCustomCmd, setSelectedCustomCmd] = useState("");
  const [directRunCmd, setDirectRunCmd] = useState<string | null>(null);

  const handleRunCustom = () => {
    if (!selectedCustomCmd) return;
    void executeCustom(selectedCustomCmd, command, `custom:${selectedCustomCmd}`);
  };

  // Reset selected custom command when switching to custom mode
  useEffect(() => {
    if (isCustom && customCommands && customCommands.length > 0 && !selectedCustomCmd) {
      setSelectedCustomCmd(customCommands[0].name);
    }
  }, [isCustom, customCommands, selectedCustomCmd]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {allModes.map((mode) => (
          <button
            key={mode}
            onClick={() => {
              setActiveMode(mode);
              setCommand("");
              setError(null);
              setResult(null);
              if (mode !== "custom") setSelectedCustomCmd("");
            }}
            disabled={isRunning}
            className={`px-3 py-1.5 rounded-full border text-sm font-medium transition-colors cursor-pointer
              ${
                activeMode === mode
                  ? "border-[#00aaef] bg-[#00aaef]/10 text-[#00aaef]"
                  : "border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              }
              ${isRunning ? "opacity-50 pointer-events-none" : ""}`}
          >
            {modeLabel(mode)}
          </button>
        ))}
        {!isCustom && (
          <Badge variant="neutral">
            {isExec ? "Runs through `ddev exec`" : `Runs through \`ddev ${activeMode}\``}
          </Badge>
        )}
        {isCustom && (
          <Badge variant="neutral">Runs custom host commands from .ddev/commands/host</Badge>
        )}
      </div>

      {isCustom ? (
        // Custom commands mode
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Custom Commands
              </h3>
              <button
                onClick={fetchCustomCommands}
                disabled={loadingCustom}
                className="p-1 rounded hover:bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
                title="Refresh custom commands"
              >
                <RefreshCw size={14} className={loadingCustom ? "animate-spin" : ""} />
              </button>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              Host commands defined in <span className="font-mono text-xs">.ddev/commands/host/</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {customCommands?.map((cmd) => (
              <Button
                key={cmd.name}
                size="sm"
                variant={selectedCustomCmd === cmd.name ? "primary" : "secondary"}
                onClick={() => {
                  setDirectRunCmd(cmd.name);
                  void executeCustom(cmd.name, "", `custom:${cmd.name}`).finally(() =>
                    setDirectRunCmd(null),
                  );
                }}
                loading={directRunCmd === cmd.name}
                disabled={isRunning}
                title={cmd.description || cmd.name}
              >
                {cmd.name}
              </Button>
            ))}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="custom-command-args"
              className="text-sm font-medium text-[var(--text-primary)]"
            >
              Run with arguments
            </label>
            <div className="flex flex-col gap-2 md:flex-row">
              <select
                value={selectedCustomCmd}
                onChange={(e) => setSelectedCustomCmd(e.target.value)}
                disabled={isRunning}
                className="px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[#00aaef]/30 focus:border-[#00aaef]"
              >
                {customCommands?.map((cmd) => (
                  <option key={cmd.name} value={cmd.name}>
                    {cmd.name}
                  </option>
                ))}
              </select>
              <input
                id="custom-command-args"
                type="text"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !isRunning && selectedCustomCmd) {
                    handleRunCustom();
                  }
                }}
                placeholder="optional arguments"
                disabled={isRunning}
                className="flex-1 px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[#00aaef]/30 focus:border-[#00aaef]"
              />
              <Button
                variant="primary"
                icon={<Terminal size={14} />}
                onClick={handleRunCustom}
                loading={runningAction === `custom:${selectedCustomCmd}` && !!command.trim()}
                disabled={isRunning || !selectedCustomCmd}
              >
                Run
              </Button>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Select a command and optionally provide arguments, or click a command button above to run it directly.
            </p>
          </div>
        </div>
      ) : (
        // Standard tool/exec mode
        <>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                {modeLabel(activeMode)}
              </h3>
              {!isExec && activeMode === preferred && (
                <Badge variant="info">Recommended for {detail.project_type || "this project"}</Badge>
              )}
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              {isExec
                ? "Run any command inside the project container via ddev exec."
                : TOOL_CONFIGS[activeMode as ProjectTool].description}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(isExec ? EXEC_PRESETS : TOOL_CONFIGS[activeMode as ProjectTool].presets).map(
              (preset) => (
                <Button
                  key={preset.command}
                  size="sm"
                  variant="secondary"
                  onClick={() => handleRun(preset.command, `preset:${preset.command}`)}
                  loading={runningAction === `preset:${preset.command}`}
                  disabled={isRunning}
                >
                  {preset.label}
                </Button>
              ),
            )}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="tool-command"
              className="text-sm font-medium text-[var(--text-primary)]"
            >
              {isExec ? "Command" : "Custom command"}
            </label>
            <div className="flex flex-col gap-2 md:flex-row">
              {isExec && serviceNames.length > 1 && (
                <select
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                  disabled={isRunning}
                  className="px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[#00aaef]/30 focus:border-[#00aaef]"
                >
                  {serviceNames.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              )}
              <input
                id="tool-command"
                type="text"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !isRunning && command.trim()) {
                    handleRun(command, "__custom__");
                  }
                }}
                placeholder={
                  isExec
                    ? "ls -la /var/www/html"
                    : TOOL_CONFIGS[activeMode as ProjectTool].placeholder
                }
                disabled={isRunning}
                className="flex-1 px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[#00aaef]/30 focus:border-[#00aaef]"
              />
              <Button
                variant="primary"
                icon={<Terminal size={14} />}
                onClick={() => handleRun(command, "__custom__")}
                loading={runningAction === "__custom__"}
                disabled={isRunning || (isExec && !command.trim())}
              >
                Run
              </Button>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              {isExec
                ? "Run any shell command inside the container. Use the service selector to target a specific container."
                : "Leave it empty to open the tool\u0027s help output."}
            </p>
          </div>
        </>
      )}

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </div>
      ) : result ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Terminal size={12} />
            <span className="font-mono">{result.command}</span>
          </div>
          <pre className="overflow-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100 whitespace-pre-wrap break-words">
            {result.output || "Command completed with no output."}
          </pre>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-[var(--border)] px-4 py-6 text-sm text-[var(--text-secondary)]">
          Run a preset or custom command to see output here.
        </div>
      )}
    </div>
  );
}

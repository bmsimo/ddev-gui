import { invoke, Channel } from "@tauri-apps/api/core";
import type {
  CustomCommand,
  DdevAddon,
  DdevProject,
  DdevProjectDetail,
  DiskUsage,
  DockerHealth,
  InstalledAddon,
  LogEvent,
  PortConflict,
  ProjectTool,
  ProviderSyncEvent,
  RouterHealth,
  ServiceResourceStats,
  ShareEvent,
  ShareStatus,
  ToolCommandResult,
} from "../types/ddev";

export async function listProjects(): Promise<DdevProject[]> {
  return invoke<DdevProject[]>("list_projects");
}

export async function describeProject(
  name: string,
): Promise<DdevProjectDetail> {
  return invoke<DdevProjectDetail>("describe_project", { name });
}

export async function startProject(name: string): Promise<string> {
  return invoke<string>("start_project", { name });
}

export async function stopProject(name: string): Promise<string> {
  return invoke<string>("stop_project", { name });
}

export async function restartProject(name: string): Promise<string> {
  return invoke<string>("restart_project", { name });
}

export async function poweroff(): Promise<string> {
  return invoke<string>("poweroff");
}

export async function deleteProject(
  name: string,
  omitSnapshot: boolean,
): Promise<string> {
  return invoke<string>("delete_project", { name, omitSnapshot });
}

export async function getDdevVersion(): Promise<string> {
  return invoke<string>("get_ddev_version");
}

export async function launchProject(name: string): Promise<string> {
  return invoke<string>("launch_project", { name });
}

export async function openMailpit(name: string): Promise<string> {
  return invoke<string>("open_mailpit", { name });
}

export async function openSsh(name: string): Promise<string> {
  return invoke<string>("open_ssh", { name });
}

export async function startShare(
  name: string,
  provider: string | null,
  providerArgs: string | null,
  onEvent: (event: ShareEvent) => void,
): Promise<void> {
  const channel = new Channel<ShareEvent>();
  channel.onmessage = onEvent;
  return invoke("start_share", {
    name,
    provider,
    providerArgs,
    onEvent: channel,
  });
}

export async function stopShare(): Promise<void> {
  return invoke("stop_share");
}

export async function getShareStatus(): Promise<ShareStatus | null> {
  return invoke<ShareStatus | null>("get_share_status");
}

export async function getProjectResourceStats(
  services: Array<{ serviceName: string; containerName: string }>,
): Promise<ServiceResourceStats[]> {
  return invoke<ServiceResourceStats[]>("get_project_resource_stats", { services });
}

export async function setXdebugEnabled(
  name: string,
  enabled: boolean,
): Promise<string> {
  return invoke<string>("set_xdebug_enabled", { name, enabled });
}

export async function streamLogs(
  name: string,
  service: string | null,
  follow: boolean,
  onEvent: (event: LogEvent) => void,
): Promise<void> {
  const channel = new Channel<LogEvent>();
  channel.onmessage = onEvent;
  return invoke("stream_logs", { name, service, follow, onEvent: channel });
}

export async function stopLogStream(): Promise<void> {
  return invoke("stop_log_stream");
}

export async function listSnapshots(name: string): Promise<string[]> {
  return invoke<string[]>("list_snapshots", { name });
}

export async function createSnapshot(
  name: string,
  snapshotName?: string,
): Promise<string> {
  return invoke<string>("create_snapshot", {
    name,
    snapshotName: snapshotName ?? null,
  });
}

export async function restoreSnapshot(
  name: string,
  snapshotName: string,
): Promise<string> {
  return invoke<string>("restore_snapshot", { name, snapshotName });
}

export async function deleteSnapshot(
  name: string,
  snapshotName: string,
): Promise<string> {
  return invoke<string>("delete_snapshot", { name, snapshotName });
}

export async function openDatabaseClient(
  name: string,
  client: string,
): Promise<string> {
  return invoke<string>("open_database_client", { name, client });
}

export async function exportDb(
  name: string,
  filePath: string,
): Promise<string> {
  return invoke<string>("export_db", { name, filePath });
}

export async function importDb(
  name: string,
  filePath: string,
): Promise<string> {
  return invoke<string>("import_db", { name, filePath });
}

// ── Phase 3: Create project wizard & config editor ──

export async function pickDirectory(): Promise<string | null> {
  return invoke<string | null>("pick_directory");
}

export async function createProject(params: {
  dir: string;
  projectName: string;
  projectType: string;
  phpVersion: string;
  database: string;
  docroot: string;
}): Promise<string> {
  return invoke<string>("create_project", {
    dir: params.dir,
    projectName: params.projectName,
    projectType: params.projectType,
    phpVersion: params.phpVersion,
    database: params.database,
    docroot: params.docroot,
  });
}

export async function readProjectConfig(approot: string): Promise<string> {
  return invoke<string>("read_project_config", { approot });
}

export async function writeProjectConfig(
  approot: string,
  content: string,
): Promise<void> {
  return invoke<void>("write_project_config", { approot, content });
}

// ── Addons ──

export async function listAvailableAddons(): Promise<DdevAddon[]> {
  return invoke<DdevAddon[]>("list_available_addons");
}

export async function listInstalledAddons(
  name: string,
): Promise<InstalledAddon[]> {
  return invoke<InstalledAddon[]>("list_installed_addons", { name });
}

export async function installAddon(
  name: string,
  addon: string,
): Promise<string> {
  return invoke<string>("install_addon", { name, addon });
}

export async function removeAddon(
  name: string,
  addon: string,
): Promise<string> {
  return invoke<string>("remove_addon", { name, addon });
}

export async function execCommand(
  approot: string,
  command: string,
  service?: string,
): Promise<ToolCommandResult> {
  return invoke<ToolCommandResult>("exec_command", {
    approot,
    command,
    service: service ?? null,
  });
}

export async function runProjectTool(
  approot: string,
  tool: ProjectTool,
  command: string,
): Promise<ToolCommandResult> {
  return invoke<ToolCommandResult>("run_project_tool", {
    approot,
    tool,
    command,
  });
}

export async function listCustomCommands(
  approot: string,
): Promise<CustomCommand[]> {
  return invoke<CustomCommand[]>("list_custom_commands", { approot });
}

export async function runCustomCommand(
  approot: string,
  name: string,
  args: string,
): Promise<ToolCommandResult> {
  return invoke<ToolCommandResult>("run_custom_command", { approot, name, args });
}

// ── Providers ──

export async function listProviders(approot: string): Promise<string[]> {
  return invoke<string[]>("list_providers", { approot });
}

export async function pullProvider(
  name: string,
  provider: string,
  onEvent: (event: ProviderSyncEvent) => void,
): Promise<void> {
  const channel = new Channel<ProviderSyncEvent>();
  channel.onmessage = onEvent;
  return invoke("pull_provider", { name, provider, onEvent: channel });
}

export async function pushProvider(
  name: string,
  provider: string,
  onEvent: (event: ProviderSyncEvent) => void,
): Promise<void> {
  const channel = new Channel<ProviderSyncEvent>();
  channel.onmessage = onEvent;
  return invoke("push_provider", { name, provider, onEvent: channel });
}

export async function stopProviderSync(): Promise<void> {
  return invoke("stop_provider_sync");
}

// ── Health ──

export async function getDockerHealth(): Promise<DockerHealth> {
  return invoke<DockerHealth>("get_docker_health");
}

export async function getRouterHealth(): Promise<RouterHealth> {
  return invoke<RouterHealth>("get_router_health");
}

export async function getDiskUsage(): Promise<DiskUsage> {
  return invoke<DiskUsage>("get_disk_usage");
}

export async function checkPortConflicts(name: string): Promise<PortConflict[]> {
  return invoke<PortConflict[]>("check_port_conflicts", { name });
}

export type ProjectStatus = "running" | "stopped" | "paused" | "unknown";

export interface DdevProject {
  name: string;
  status: ProjectStatus;
  status_desc: string;
  project_type: string;
  approot: string;
  primary_url: string;
  httpurl: string;
  httpsurl: string;
  mailpit_url: string;
  router: string;
  shortroot: string;
  nodejs_version: string;
}

export interface DdevProjectDetail {
  name: string;
  status: ProjectStatus;
  status_desc: string;
  project_type: string;
  approot: string;
  primary_url: string;
  httpurl: string;
  httpsurl: string;
  mailpit_url: string;
  php_version: string;
  webserver_type: string;
  router: string;
  nodejs_version: string;
  database_type: string;
  xdebug_enabled: boolean;
  dbinfo: DbInfo | null;
  urls: string[];
  services: Record<string, ServiceInfo>;
}

export interface DbInfo {
  database_type: string;
  dbname: string;
  host: string;
  username: string;
  password: string;
  port: number;
  published_port: number;
}

export interface ServiceInfo {
  status: string;
  short_name: string;
  full_name: string;
  image: string;
  http_ports: PortMapping[];
  https_ports: PortMapping[];
}

export interface PortMapping {
  host_port: number;
  container_port: number;
}

export type ProjectTool = "drush" | "wp" | "artisan";

export interface CustomCommand {
  name: string;
  description: string;
}

export interface ToolCommandResult {
  command: string;
  output: string;
}

export interface DdevAddon {
  title: string;
  github_url: string;
  description: string;
  user: string;
  repo: string;
  tag_name: string | null;
  dependencies: string[];
  addon_type: string;
  stars: number;
}

export interface InstalledAddon {
  name: string;
}

export interface LogEvent {
  type: "Line" | "Error" | "Finished";
  content?: string;
  message?: string;
}

export interface LogLine {
  id: number;
  text: string;
}

export interface ShareStatus {
  projectName: string;
  provider: string;
  url?: string | null;
  isRunning: boolean;
}

export interface ShareEvent {
  type: "Line" | "Url" | "Error" | "Finished";
  content?: string;
  url?: string;
  message?: string;
}

export interface ProviderSyncEvent {
  type: "Line" | "Error" | "Finished";
  content?: string;
  message?: string;
  success?: boolean;
}

export interface DockerHealth {
  running: boolean;
  version: string;
  containersRunning: number;
}

export interface RouterHealth {
  running: boolean;
  healthy: boolean;
  status: string;
}

export interface DiskUsage {
  images: string;
  containers: string;
  volumes: string;
  buildCache: string;
  reclaimable: string;
}

export interface PortConflict {
  port: number;
  service: string;
  conflictWith: string;
}

export interface ServiceResourceStats {
  serviceName: string;
  containerName: string;
  cpu: string;
  memoryUsage: string;
  memoryPercent: string;
  netIo: string;
  blockIo: string;
  pids: string;
}

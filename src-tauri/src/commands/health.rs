use crate::ddev::DdevExecutor;
use crate::error::{DdevGuiError, Result};
use crate::models::DdevProjectDetail;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DockerHealth {
    pub running: bool,
    pub version: String,
    pub containers_running: u32,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RouterHealth {
    pub running: bool,
    pub healthy: bool,
    pub status: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DiskUsage {
    pub images: String,
    pub containers: String,
    pub volumes: String,
    pub build_cache: String,
    pub reclaimable: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PortConflict {
    pub port: u16,
    pub service: String,
    pub conflict_with: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "PascalCase")]
struct DockerInfoJson {
    #[serde(default)]
    server_version: String,
    #[serde(default)]
    containers_running: u32,
}

#[derive(Debug, Deserialize)]
struct DockerStateJson {
    #[serde(rename = "Status", default)]
    status: String,
    #[serde(rename = "Running", default)]
    running: bool,
    #[serde(rename = "Health", default)]
    health: Option<DockerHealthJson>,
}

#[derive(Debug, Deserialize)]
struct DockerHealthJson {
    #[serde(rename = "Status", default)]
    status: String,
}

#[derive(Debug, Deserialize)]
struct DockerDfRow {
    #[serde(default, rename = "Type")]
    type_field: String,
    #[serde(default, rename = "TotalCount")]
    total_count: String,
    #[serde(default, rename = "Size")]
    size: String,
    #[serde(default, rename = "Reclaimable")]
    reclaimable: String,
}

#[tauri::command]
pub async fn get_docker_health() -> Result<DockerHealth> {
    let output = tauri::async_runtime::spawn_blocking(|| {
        std::process::Command::new("docker")
            .args(["info", "--format", "{{json .}}"])
            .output()
    })
    .await
    .map_err(|e| DdevGuiError::CommandFailed(format!("Docker info task failed: {}", e)))?
    .map_err(DdevGuiError::Io)?;

    if !output.status.success() {
        return Ok(DockerHealth {
            running: false,
            version: String::new(),
            containers_running: 0,
        });
    }

    let stdout = String::from_utf8_lossy(&output.stdout);
    let info: DockerInfoJson = serde_json::from_str(stdout.trim()).unwrap_or(DockerInfoJson {
        server_version: String::new(),
        containers_running: 0,
    });

    Ok(DockerHealth {
        running: true,
        version: info.server_version,
        containers_running: info.containers_running,
    })
}

#[tauri::command]
pub async fn get_router_health() -> Result<RouterHealth> {
    let output = tauri::async_runtime::spawn_blocking(|| {
        std::process::Command::new("docker")
            .args(["inspect", "ddev-router", "--format", "{{json .State}}"])
            .output()
    })
    .await
    .map_err(|e| DdevGuiError::CommandFailed(format!("Docker inspect task failed: {}", e)))?
    .map_err(DdevGuiError::Io)?;

    if !output.status.success() {
        return Ok(RouterHealth {
            running: false,
            healthy: false,
            status: "not found".to_string(),
        });
    }

    let stdout = String::from_utf8_lossy(&output.stdout);
    let state: DockerStateJson = serde_json::from_str(stdout.trim()).unwrap_or(DockerStateJson {
        status: "unknown".to_string(),
        running: false,
        health: None,
    });

    let healthy = state
        .health
        .as_ref()
        .map(|h| h.status == "healthy")
        .unwrap_or(state.running);

    Ok(RouterHealth {
        running: state.running,
        healthy,
        status: state.status,
    })
}

#[tauri::command]
pub async fn get_disk_usage() -> Result<DiskUsage> {
    let output = tauri::async_runtime::spawn_blocking(|| {
        std::process::Command::new("docker")
            .args(["system", "df", "--format", "{{json .}}"])
            .output()
    })
    .await
    .map_err(|e| DdevGuiError::CommandFailed(format!("Docker df task failed: {}", e)))?
    .map_err(DdevGuiError::Io)?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(DdevGuiError::CommandFailed(format!(
            "docker system df failed: {}",
            stderr.trim()
        )));
    }

    let stdout = String::from_utf8_lossy(&output.stdout);
    let mut usage = DiskUsage {
        images: String::new(),
        containers: String::new(),
        volumes: String::new(),
        build_cache: String::new(),
        reclaimable: String::new(),
    };

    let mut reclaimable_parts: Vec<String> = Vec::new();

    for line in stdout.lines() {
        let line = line.trim();
        if line.is_empty() {
            continue;
        }
        if let Ok(row) = serde_json::from_str::<DockerDfRow>(line) {
            let size_info = format!("{} ({})", row.size, row.total_count);
            match row.type_field.as_str() {
                "Images" => usage.images = size_info,
                "Containers" => usage.containers = size_info,
                "Local Volumes" => usage.volumes = size_info,
                "Build Cache" => usage.build_cache = size_info,
                _ => {}
            }
            if !row.reclaimable.is_empty() {
                reclaimable_parts.push(row.reclaimable);
            }
        }
    }

    usage.reclaimable = reclaimable_parts.join(" / ");
    Ok(usage)
}

#[tauri::command]
pub async fn check_port_conflicts(name: String) -> Result<Vec<PortConflict>> {
    let detail: DdevProjectDetail =
        DdevExecutor::run_json_async(vec!["describe".to_string(), name]).await?;

    let mut expected_ports: Vec<(u16, String)> = Vec::new();
    for (service_name, service) in &detail.services {
        for pm in &service.http_ports {
            if let Ok(port) = u16::try_from(pm.host_port) {
                if port > 0 {
                    expected_ports.push((port, service_name.clone()));
                }
            }
        }
        for pm in &service.https_ports {
            if let Ok(port) = u16::try_from(pm.host_port) {
                if port > 0 {
                    expected_ports.push((port, service_name.clone()));
                }
            }
        }
    }

    if let Some(dbinfo) = &detail.dbinfo {
        if let Ok(port) = u16::try_from(dbinfo.published_port) {
            if port > 0 {
                expected_ports.push((port, "db".to_string()));
            }
        }
    }

    let tasks: Vec<_> = expected_ports
        .into_iter()
        .map(|(port, service_name)| {
            tauri::async_runtime::spawn_blocking(move || {
                let port_str = port.to_string();

                #[cfg(target_os = "macos")]
                let output = std::process::Command::new("lsof")
                    .args(["-i", &format!(":{}", port_str), "-sTCP:LISTEN", "-t"])
                    .output();
                #[cfg(target_os = "linux")]
                let output = std::process::Command::new("ss")
                    .args(["-tlnp", &format!("sport = :{}", port_str)])
                    .output();
                #[cfg(target_os = "windows")]
                let output = std::process::Command::new("netstat")
                    .args(["-ano", "-p", "TCP"])
                    .output();

                output.map(|o| (port, service_name, o))
            })
        })
        .collect();

    let mut conflicts = Vec::new();
    for task in tasks {
        let (port, service_name, output) = task
            .await
            .map_err(|e| DdevGuiError::CommandFailed(format!("Port check failed: {}", e)))?
            .map_err(DdevGuiError::Io)?;

        let stdout = String::from_utf8_lossy(&output.stdout);

        // On Linux, `ss` always emits a header line; a real listener produces a second line.
        // On macOS, `lsof -t` emits only PIDs (no header).
        #[cfg(target_os = "linux")]
        let data_lines: Vec<&str> = stdout
            .lines()
            .skip(1)
            .filter(|l| !l.trim().is_empty())
            .collect();
        #[cfg(not(target_os = "linux"))]
        let data_lines: Vec<&str> = stdout.lines().filter(|l| !l.trim().is_empty()).collect();

        if output.status.success() && !data_lines.is_empty() {
            conflicts.push(PortConflict {
                port,
                service: service_name,
                conflict_with: data_lines[0].trim().to_string(),
            });
        }
    }

    Ok(conflicts)
}

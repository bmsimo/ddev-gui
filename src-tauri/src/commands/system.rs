use crate::ddev::DdevExecutor;
use crate::error::{DdevGuiError, Result};
use crate::models::DdevProjectDetail;
use crate::state::{AppState, ShareSessionStatus, SharedChild};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::Arc;
use tauri::ipc::Channel;
use tauri::State;
#[allow(deprecated)]
use tauri_plugin_shell::open::open;
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;

#[derive(Clone, Serialize)]
#[serde(tag = "type")]
pub enum ShareEvent {
    Line { content: String },
    Url { url: String },
    Error { message: String },
    Finished,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ServiceResourceStats {
    pub service_name: String,
    pub container_name: String,
    pub cpu: String,
    pub memory_usage: String,
    pub memory_percent: String,
    pub net_io: String,
    pub block_io: String,
    pub pids: String,
}

#[derive(Debug, Deserialize)]
struct DockerStatsRow {
    #[serde(rename = "Name")]
    name: String,
    #[serde(rename = "CPUPerc")]
    cpu_perc: String,
    #[serde(rename = "MemUsage")]
    mem_usage: String,
    #[serde(rename = "MemPerc")]
    mem_perc: String,
    #[serde(rename = "NetIO")]
    net_io: String,
    #[serde(rename = "BlockIO")]
    block_io: String,
    #[serde(rename = "PIDs")]
    pids: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ServiceResourceTarget {
    service_name: String,
    container_name: String,
}

fn open_url(url: &str) -> Result<String> {
    #[allow(deprecated)]
    open::<&str>(None, url, None)
        .map_err(|e| DdevGuiError::CommandFailed(format!("Failed to open {}: {}", url, e)))?;

    Ok(format!("Opened {}", url))
}

async fn kill_child(shared_child: &SharedChild) {
    let mut child = {
        let mut guard = shared_child.lock().await;
        guard.take()
    };

    if let Some(mut child) = child.take() {
        let _ = child.kill().await;
        let _ = child.wait().await;
    }
}

fn extract_share_url(line: &str) -> Option<String> {
    if let Some(rest) = line
        .split_once("Tunnel URL:")
        .map(|(_, value)| value.trim())
    {
        let url = rest.split_whitespace().next()?.trim_matches('"');
        if url.starts_with("http://") || url.starts_with("https://") {
            return Some(url.to_string());
        }
    }

    if let Some(rest) = line
        .split_once("DDEV_SHARE_URL=")
        .map(|(_, value)| value.trim())
    {
        let url = rest.split_whitespace().next()?.trim_matches('"');
        if url.starts_with("http://") || url.starts_with("https://") {
            return Some(url.to_string());
        }
    }

    None
}

#[tauri::command]
pub async fn get_ddev_version() -> Result<String> {
    let output = DdevExecutor::run_action_async(vec!["version".to_string()]).await?;
    // Extract just the version line
    for line in output.lines() {
        if line.contains("DDEV version") || line.starts_with("ddev version") {
            return Ok(line.trim().to_string());
        }
    }
    Ok(output
        .lines()
        .next()
        .unwrap_or("unknown")
        .trim()
        .to_string())
}

#[tauri::command]
pub async fn launch_project(name: String) -> Result<String> {
    let detail: DdevProjectDetail =
        DdevExecutor::run_json_async(vec!["describe".to_string(), name.clone()]).await?;
    let url = [
        detail.primary_url.as_str(),
        detail.httpsurl.as_str(),
        detail.httpurl.as_str(),
    ]
    .into_iter()
    .find(|value| !value.is_empty())
    .or_else(|| {
        detail
            .urls
            .iter()
            .find(|value| !value.is_empty())
            .map(String::as_str)
    })
    .ok_or_else(|| {
        DdevGuiError::CommandFailed(format!("No launchable URL found for project {}", name))
    })?;

    open_url(url)
}

#[tauri::command]
pub async fn open_mailpit(name: String) -> Result<String> {
    let detail: DdevProjectDetail =
        DdevExecutor::run_json_async(vec!["describe".to_string(), name.clone()]).await?;
    if detail.mailpit_url.is_empty() {
        return Err(DdevGuiError::CommandFailed(format!(
            "No Mailpit URL found for project {}",
            name
        )));
    }

    open_url(&detail.mailpit_url)
}

#[tauri::command]
pub fn open_ssh(name: String) -> Result<String> {
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("osascript")
            .args([
                "-e",
                &format!(
                    "tell application \"Terminal\" to do script \"ddev ssh -s web -d /var/www/html\" & activate"
                ),
            ])
            .output()
            .map_err(|e| crate::error::DdevGuiError::Io(e))?;
        Ok(format!("Opened SSH for {}", name))
    }

    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("cmd")
            .args([
                "/c",
                "start",
                "cmd",
                "/k",
                &format!("ddev ssh -s web -d /var/www/html"),
            ])
            .output()
            .map_err(|e| crate::error::DdevGuiError::Io(e))?;
        Ok(format!("Opened SSH for {}", name))
    }

    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("x-terminal-emulator")
            .args(["-e", &format!("ddev ssh -s web -d /var/www/html")])
            .output()
            .map_err(|e| crate::error::DdevGuiError::Io(e))?;
        Ok(format!("Opened SSH for {}", name))
    }
}

#[tauri::command]
pub async fn start_share(
    name: String,
    provider: Option<String>,
    provider_args: Option<String>,
    on_event: Channel<ShareEvent>,
    state: State<'_, AppState>,
) -> std::result::Result<(), String> {
    let selected_provider = provider
        .as_deref()
        .filter(|value| !value.trim().is_empty())
        .unwrap_or("ngrok")
        .to_string();

    let mut args = vec!["share".to_string(), name.clone()];
    if !selected_provider.is_empty() {
        args.push("--provider".to_string());
        args.push(selected_provider.clone());
    }
    if let Some(extra_args) = provider_args.filter(|value| !value.trim().is_empty()) {
        args.push("--provider-args".to_string());
        args.push(extra_args);
    }

    let mut child = Command::new(DdevExecutor::ddev_path())
        .args(&args)
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to spawn ddev share: {}", e))?;

    let stdout = child
        .stdout
        .take()
        .ok_or("Failed to capture share stdout")?;
    let stderr = child
        .stderr
        .take()
        .ok_or("Failed to capture share stderr")?;

    let shared_child = Arc::new(tokio::sync::Mutex::new(Some(child)));
    let previous_child = {
        let mut active = state.active_share_stream.lock().await;
        active.replace(shared_child.clone())
    };

    if let Some(previous_child) = previous_child {
        kill_child(&previous_child).await;
    }

    {
        let mut status = state.active_share_status.lock().await;
        *status = Some(ShareSessionStatus {
            project_name: name.clone(),
            provider: selected_provider.clone(),
            url: None,
            is_running: true,
        });
    }

    let (tx, mut rx) = tokio::sync::mpsc::unbounded_channel::<String>();

    let stdout_tx = tx.clone();
    let stdout_task = tokio::spawn(async move {
        let mut lines = BufReader::new(stdout).lines();
        while let Ok(Some(line)) = lines.next_line().await {
            let _ = stdout_tx.send(line);
        }
    });

    let stderr_tx = tx.clone();
    let stderr_task = tokio::spawn(async move {
        let mut lines = BufReader::new(stderr).lines();
        while let Ok(Some(line)) = lines.next_line().await {
            let _ = stderr_tx.send(line);
        }
    });
    drop(tx);

    while let Some(line) = rx.recv().await {
        if let Some(url) = extract_share_url(&line) {
            {
                let mut status = state.active_share_status.lock().await;
                if let Some(current) = status.as_mut() {
                    current.url = Some(url.clone());
                }
            }
            let _ = on_event.send(ShareEvent::Url { url });
        }

        let _ = on_event.send(ShareEvent::Line { content: line });
    }

    let _ = stdout_task.await;
    let _ = stderr_task.await;

    let mut child = {
        let mut guard = shared_child.lock().await;
        guard.take()
    };

    let status = if let Some(mut child) = child.take() {
        Some(
            child
                .wait()
                .await
                .map_err(|e| format!("Failed to wait for share process: {}", e))?,
        )
    } else {
        None
    };

    if let Some(status) = status.filter(|status| !status.success()) {
        let _ = on_event.send(ShareEvent::Error {
            message: format!("ddev share exited with status: {}", status),
        });
    }

    {
        let mut active = state.active_share_stream.lock().await;
        if active
            .as_ref()
            .is_some_and(|current| Arc::ptr_eq(current, &shared_child))
        {
            *active = None;
        }
    }

    {
        let mut status = state.active_share_status.lock().await;
        if status
            .as_ref()
            .is_some_and(|current| current.project_name == name)
        {
            *status = None;
        }
    }

    let _ = on_event.send(ShareEvent::Finished);
    Ok(())
}

#[tauri::command]
pub async fn stop_share(state: State<'_, AppState>) -> std::result::Result<(), String> {
    let active_child = {
        let mut active = state.active_share_stream.lock().await;
        active.take()
    };

    {
        let mut status = state.active_share_status.lock().await;
        *status = None;
    }

    if let Some(active_child) = active_child {
        kill_child(&active_child).await;
    }

    Ok(())
}

#[tauri::command]
pub async fn get_share_status(state: State<'_, AppState>) -> Result<Option<ShareSessionStatus>> {
    Ok(state.active_share_status.lock().await.clone())
}

#[tauri::command]
pub async fn get_project_resource_stats(
    services: Vec<ServiceResourceTarget>,
) -> Result<Vec<ServiceResourceStats>> {
    let container_to_service: HashMap<String, String> = services
        .into_iter()
        .filter(|service| !service.container_name.is_empty())
        .map(|service| (service.container_name, service.service_name))
        .collect();

    if container_to_service.is_empty() {
        return Ok(Vec::new());
    }

    let output = tokio::task::spawn_blocking(move || {
        let mut command = std::process::Command::new("docker");
        command.args(["stats", "--no-stream", "--format", "json"]);
        command.args(container_to_service.keys());
        command
            .output()
            .map(|output| (output, container_to_service))
    })
    .await
    .map_err(|err| DdevGuiError::CommandFailed(format!("Docker stats task failed: {}", err)))?
    .map_err(DdevGuiError::Io)?;

    let (output, container_to_service) = output;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(DdevGuiError::CommandFailed(format!(
            "docker stats failed: {}",
            stderr.trim()
        )));
    }

    let stats = String::from_utf8_lossy(&output.stdout)
        .lines()
        .filter(|line| !line.trim().is_empty())
        .filter_map(|line| serde_json::from_str::<DockerStatsRow>(line).ok())
        .filter_map(|row| {
            container_to_service
                .get(&row.name)
                .map(|service_name| ServiceResourceStats {
                    service_name: service_name.clone(),
                    container_name: row.name,
                    cpu: row.cpu_perc,
                    memory_usage: row.mem_usage,
                    memory_percent: row.mem_perc,
                    net_io: row.net_io,
                    block_io: row.block_io,
                    pids: row.pids,
                })
        })
        .collect();

    Ok(stats)
}

#[tauri::command]
pub async fn set_xdebug_enabled(name: String, enabled: bool) -> Result<String> {
    let detail: DdevProjectDetail =
        DdevExecutor::run_json_async(vec!["describe".to_string(), name.clone()]).await?;

    DdevExecutor::run_action_in_dir_async(
        vec![
            "xdebug".to_string(),
            if enabled {
                "enable".to_string()
            } else {
                "disable".to_string()
            },
        ],
        std::path::PathBuf::from(detail.approot),
    )
    .await?;

    Ok(format!(
        "Xdebug {} for {}",
        if enabled { "enabled" } else { "disabled" },
        name
    ))
}

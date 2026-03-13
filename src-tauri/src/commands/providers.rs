use crate::ddev::DdevExecutor;
use crate::error::{DdevGuiError, Result};
use crate::state::{AppState, SharedChild};
use serde::Serialize;
use std::sync::Arc;
use tauri::ipc::Channel;
use tauri::State;
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;

#[derive(Clone, Serialize)]
#[serde(tag = "type")]
pub enum ProviderSyncEvent {
    Line { content: String },
    Error { message: String },
    Finished { success: bool },
}

#[tauri::command]
pub async fn list_providers(approot: String) -> Result<Vec<String>> {
    let providers_dir = std::path::PathBuf::from(&approot)
        .join(".ddev")
        .join("providers");

    if !tokio::fs::try_exists(&providers_dir).await.unwrap_or(false) {
        return Ok(Vec::new());
    }

    let mut providers = Vec::new();
    let mut entries = tokio::fs::read_dir(&providers_dir)
        .await
        .map_err(DdevGuiError::Io)?;

    while let Some(entry) = entries.next_entry().await.map_err(DdevGuiError::Io)? {
        let path = entry.path();
        if path.extension().and_then(|e| e.to_str()) == Some("yaml") {
            if let Some(stem) = path.file_stem().and_then(|s| s.to_str()) {
                providers.push(stem.to_string());
            }
        }
    }

    providers.sort();
    Ok(providers)
}

#[tauri::command]
pub async fn pull_provider(
    name: String,
    provider: String,
    on_event: Channel<ProviderSyncEvent>,
    state: State<'_, AppState>,
) -> std::result::Result<(), String> {
    run_provider_sync("pull", name, provider, on_event, state).await
}

#[tauri::command]
pub async fn push_provider(
    name: String,
    provider: String,
    on_event: Channel<ProviderSyncEvent>,
    state: State<'_, AppState>,
) -> std::result::Result<(), String> {
    run_provider_sync("push", name, provider, on_event, state).await
}

#[tauri::command]
pub async fn stop_provider_sync(state: State<'_, AppState>) -> std::result::Result<(), String> {
    let active_child = {
        let mut active = state.active_provider_sync.lock().await;
        active.take()
    };

    if let Some(active_child) = active_child {
        let mut child = {
            let mut guard = active_child.lock().await;
            guard.take()
        };

        if let Some(mut child) = child {
            let _ = child.kill().await;
            let _ = child.wait().await;
        }
    }

    Ok(())
}

async fn run_provider_sync(
    action: &str,
    name: String,
    provider: String,
    on_event: Channel<ProviderSyncEvent>,
    state: State<'_, AppState>,
) -> std::result::Result<(), String> {
    let args = vec![action.to_string(), provider.clone()];

    let mut child = Command::new(DdevExecutor::ddev_path())
        .args(&args)
        .current_dir(std::path::PathBuf::from(
            get_approot(&name)
                .await
                .map_err(|e| format!("Failed to get project root: {}", e))?,
        ))
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to spawn ddev {}: {}", action, e))?;

    let stdout = child.stdout.take().ok_or("Failed to capture stdout")?;
    let stderr = match child.stderr.take() {
        Some(s) => s,
        None => {
            let _ = child.kill().await;
            return Err("Failed to capture stderr".to_string());
        }
    };

    // Kill any previous sync before registering the new one.
    let previous_child = {
        let mut active = state.active_provider_sync.lock().await;
        active.take()
    };
    if let Some(previous_child) = previous_child {
        if let Some(mut prev) = previous_child.lock().await.take() {
            let _ = prev.kill().await;
            let _ = prev.wait().await;
        }
    }

    let shared_child: SharedChild = Arc::new(tokio::sync::Mutex::new(Some(child)));
    {
        let mut active = state.active_provider_sync.lock().await;
        *active = Some(shared_child.clone());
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
        let _ = on_event.send(ProviderSyncEvent::Line { content: line });
    }

    let _ = stdout_task.await;
    let _ = stderr_task.await;

    let mut child = {
        let mut guard = shared_child.lock().await;
        guard.take()
    };

    let success = if let Some(mut child) = child {
        let status = child
            .wait()
            .await
            .map_err(|e| format!("Failed to wait for process: {}", e))?;
        if !status.success() {
            let _ = on_event.send(ProviderSyncEvent::Error {
                message: format!("ddev {} exited with status: {}", action, status),
            });
        }
        status.success()
    } else {
        false
    };

    {
        let mut active = state.active_provider_sync.lock().await;
        if active
            .as_ref()
            .is_some_and(|current| Arc::ptr_eq(current, &shared_child))
        {
            *active = None;
        }
    }

    let _ = on_event.send(ProviderSyncEvent::Finished { success });
    Ok(())
}

async fn get_approot(name: &str) -> Result<String> {
    use crate::models::DdevProjectDetail;
    let detail: DdevProjectDetail =
        DdevExecutor::run_json_async(vec!["describe".to_string(), name.to_string()]).await?;
    Ok(detail.approot)
}

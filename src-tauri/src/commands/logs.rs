use crate::state::{AppState, SharedLogChild};
use serde::Serialize;
use std::sync::Arc;
use tauri::ipc::Channel;
use tauri::State;
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;

#[derive(Clone, Serialize)]
#[serde(tag = "type")]
pub enum LogEvent {
    Line { content: String },
    Error { message: String },
    Finished,
}

async fn kill_log_child(shared_child: &SharedLogChild) {
    let mut child = {
        let mut guard = shared_child.lock().await;
        guard.take()
    };

    if let Some(mut child) = child.take() {
        let _ = child.kill().await;
        let _ = child.wait().await;
    }
}

#[tauri::command]
pub async fn stream_logs(
    name: String,
    service: Option<String>,
    follow: bool,
    on_event: Channel<LogEvent>,
    state: State<'_, AppState>,
) -> std::result::Result<(), String> {
    let mut args = vec!["logs".to_string(), name];

    if let Some(svc) = service {
        args.push("-s".to_string());
        args.push(svc);
    }

    if follow {
        args.push("-f".to_string());
    }

    let mut child = Command::new("ddev")
        .args(&args)
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to spawn ddev logs: {}", e))?;

    let stdout = child.stdout.take().ok_or("Failed to capture stdout")?;

    let shared_child = Arc::new(tokio::sync::Mutex::new(Some(child)));
    let previous_child = {
        let mut active = state.active_log_stream.lock().await;
        active.replace(shared_child.clone())
    };

    if let Some(previous_child) = previous_child {
        kill_log_child(&previous_child).await;
    }

    let mut reader = BufReader::new(stdout).lines();

    while let Ok(Some(line)) = reader.next_line().await {
        let _ = on_event.send(LogEvent::Line { content: line });
    }

    let mut child = {
        let mut guard = shared_child.lock().await;
        guard.take()
    };

    let status = if let Some(mut child) = child.take() {
        Some(
            child
                .wait()
                .await
                .map_err(|e| format!("Failed to wait for process: {}", e))?,
        )
    } else {
        None
    };

    if let Some(status) = status.filter(|status| !status.success()) {
        let _ = on_event.send(LogEvent::Error {
            message: format!("ddev logs exited with status: {}", status),
        });
    }

    let mut active = state.active_log_stream.lock().await;
    if active
        .as_ref()
        .is_some_and(|current| Arc::ptr_eq(current, &shared_child))
    {
        *active = None;
    }

    let _ = on_event.send(LogEvent::Finished);
    Ok(())
}

#[tauri::command]
pub async fn stop_log_stream(state: State<'_, AppState>) -> std::result::Result<(), String> {
    let active_child = {
        let mut active = state.active_log_stream.lock().await;
        active.take()
    };

    if let Some(active_child) = active_child {
        kill_log_child(&active_child).await;
    }

    Ok(())
}

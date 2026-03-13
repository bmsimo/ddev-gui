use crate::ddev::DdevExecutor;
use crate::error::Result;

#[tauri::command]
pub async fn start_project(name: String) -> Result<String> {
    DdevExecutor::run_action_async(vec!["start".to_string(), name]).await
}

#[tauri::command]
pub async fn stop_project(name: String) -> Result<String> {
    DdevExecutor::run_action_async(vec!["stop".to_string(), name]).await
}

#[tauri::command]
pub async fn restart_project(name: String) -> Result<String> {
    DdevExecutor::run_action_async(vec!["restart".to_string(), name]).await
}

#[tauri::command]
pub async fn poweroff() -> Result<String> {
    DdevExecutor::run_action_async(vec!["poweroff".to_string()]).await
}

#[tauri::command]
pub async fn delete_project(name: String, omit_snapshot: bool) -> Result<String> {
    if omit_snapshot {
        DdevExecutor::run_action_async(vec![
            "delete".to_string(),
            name,
            "--omit-snapshot".to_string(),
            "-y".to_string(),
        ])
        .await
    } else {
        DdevExecutor::run_action_async(vec!["delete".to_string(), name, "-y".to_string()]).await
    }
}

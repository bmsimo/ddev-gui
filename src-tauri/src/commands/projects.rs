use crate::ddev::DdevExecutor;
use crate::error::Result;
use crate::models::{DdevProject, DdevProjectDetail};

#[tauri::command]
pub async fn list_projects() -> Result<Vec<DdevProject>> {
    DdevExecutor::run_json_async(vec!["list".to_string()]).await
}

#[tauri::command]
pub async fn describe_project(name: String) -> Result<DdevProjectDetail> {
    DdevExecutor::run_json_async(vec!["describe".to_string(), name]).await
}

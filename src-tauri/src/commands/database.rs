use crate::ddev::DdevExecutor;
use crate::error::{DdevGuiError, Result};
use crate::models::DdevProjectDetail;
use std::path::PathBuf;

fn database_client_command(client: &str) -> Result<(&'static str, &'static str)> {
    match client {
        "phpmyadmin" => Ok(("phpMyAdmin", "phpmyadmin")),
        "adminer" => Ok(("Adminer", "adminer")),
        _ => Err(DdevGuiError::CommandFailed(format!(
            "Unknown database client: {}",
            client
        ))),
    }
}

#[tauri::command]
pub async fn open_database_client(name: String, client: String) -> Result<String> {
    let (label, command) = database_client_command(&client)?;
    let detail: DdevProjectDetail =
        DdevExecutor::run_json_async(vec!["describe".to_string(), name.clone()]).await?;

    if detail.approot.trim().is_empty() {
        return Err(DdevGuiError::CommandFailed(format!(
            "No project root found for {}",
            name
        )));
    }

    DdevExecutor::run_action_in_dir_async(vec![command.to_string()], PathBuf::from(detail.approot))
        .await?;

    Ok(format!("Opened {} for {}", label, name))
}

#[tauri::command]
pub async fn export_db(name: String, file_path: String) -> Result<String> {
    DdevExecutor::run_action_async(vec![
        "export-db".to_string(),
        name,
        "--file".to_string(),
        file_path,
    ])
    .await
}

#[tauri::command]
pub async fn import_db(name: String, file_path: String) -> Result<String> {
    DdevExecutor::run_action_async(vec![
        "import-db".to_string(),
        name,
        "--file".to_string(),
        file_path,
    ])
    .await
}

#[cfg(test)]
mod tests {
    use super::database_client_command;

    #[test]
    fn maps_supported_database_clients_to_ddev_commands() {
        assert_eq!(
            database_client_command("phpmyadmin").unwrap(),
            ("phpMyAdmin", "phpmyadmin")
        );
        assert_eq!(
            database_client_command("adminer").unwrap(),
            ("Adminer", "adminer")
        );
    }

    #[test]
    fn rejects_unknown_database_clients() {
        let err = database_client_command("tableplus").unwrap_err();
        assert!(err.to_string().contains("Unknown database client"));
    }
}

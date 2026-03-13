use crate::ddev::DdevExecutor;
use crate::error::{DdevGuiError, Result};
use crate::models::DdevProject;
use std::fs;
use std::path::{Path, PathBuf};
use tauri::AppHandle;

fn command_failed(message: impl Into<String>) -> DdevGuiError {
    DdevGuiError::CommandFailed(message.into())
}

fn canonicalize_path(path: &Path, label: &str) -> Result<PathBuf> {
    fs::canonicalize(path).map_err(|e| {
        command_failed(format!(
            "Failed to resolve {} {}: {}",
            label,
            path.display(),
            e
        ))
    })
}

fn ensure_not_symlink(path: &Path, label: &str) -> Result<()> {
    let metadata = fs::symlink_metadata(path).map_err(|e| {
        command_failed(format!(
            "Failed to inspect {} {}: {}",
            label,
            path.display(),
            e
        ))
    })?;

    if metadata.file_type().is_symlink() {
        return Err(command_failed(format!(
            "{} {} must not be a symlink",
            label,
            path.display()
        )));
    }

    Ok(())
}

fn resolve_known_project_root(approot: &str) -> Result<PathBuf> {
    let approot_path = Path::new(approot);
    if approot_path.as_os_str().is_empty() {
        return Err(command_failed("Project root cannot be empty"));
    }

    let canonical_approot = canonicalize_path(approot_path, "project root")?;
    let projects: Vec<DdevProject> = DdevExecutor::run_json(&["list"])?;
    let is_known_project = projects.into_iter().any(|project| {
        if project.approot.is_empty() {
            return false;
        }

        fs::canonicalize(&project.approot)
            .map(|candidate| candidate == canonical_approot)
            .unwrap_or(false)
    });

    if !is_known_project {
        return Err(command_failed(format!(
            "Project root {} is not a known DDEV project",
            canonical_approot.display()
        )));
    }

    Ok(canonical_approot)
}

fn resolve_project_config_path(approot: &str) -> Result<PathBuf> {
    let project_root = resolve_known_project_root(approot)?;
    let ddev_dir = project_root.join(".ddev");
    let config_path = ddev_dir.join("config.yaml");

    ensure_not_symlink(&ddev_dir, ".ddev directory")?;
    ensure_not_symlink(&config_path, "config file")?;

    let canonical_config_path = canonicalize_path(&config_path, "config file")?;
    let canonical_config_parent = canonical_config_path.parent().ok_or_else(|| {
        command_failed(format!(
            "Resolved config file {} has no parent directory",
            canonical_config_path.display()
        ))
    })?;

    if canonical_config_parent != ddev_dir {
        return Err(command_failed(format!(
            "Resolved config file {} escapes the project .ddev directory",
            canonical_config_path.display()
        )));
    }

    Ok(canonical_config_path)
}

/// Pick a directory using the native OS file dialog.
#[tauri::command]
pub async fn pick_directory(app: AppHandle) -> Option<String> {
    use tauri_plugin_dialog::{DialogExt, FilePath};
    let (tx, rx) = tokio::sync::oneshot::channel::<Option<FilePath>>();
    app.dialog().file().pick_folder(move |result| {
        let _ = tx.send(result);
    });
    rx.await
        .ok()
        .flatten()
        .and_then(|fp| fp.into_path().ok())
        .map(|p| p.to_string_lossy().to_string())
}

/// Run `ddev config` in a directory to initialise a new project.
#[tauri::command]
pub async fn create_project(
    dir: String,
    project_name: String,
    project_type: String,
    php_version: String,
    database: String,
    docroot: String,
) -> Result<String> {
    let canonical_dir = canonicalize_path(Path::new(&dir), "project directory")?;
    let mut args: Vec<String> = vec!["config".to_string()];

    if !project_name.is_empty() {
        args.push(format!("--project-name={}", project_name));
    }
    if !project_type.is_empty() {
        args.push(format!("--project-type={}", project_type));
    }
    if !php_version.is_empty() {
        args.push(format!("--php-version={}", php_version));
    }
    if !database.is_empty() {
        args.push(format!("--database={}", database));
    }
    if !docroot.is_empty() {
        args.push(format!("--docroot={}", docroot));
    }

    DdevExecutor::run_action_in_dir_async(args, canonical_dir).await
}

/// Read the raw `.ddev/config.yaml` for a project.
#[tauri::command]
pub fn read_project_config(approot: String) -> Result<String> {
    let config_path = resolve_project_config_path(&approot)?;
    fs::read_to_string(&config_path).map_err(|e| {
        DdevGuiError::CommandFailed(format!("Failed to read {}: {}", config_path.display(), e))
    })
}

/// Write updated content back to `.ddev/config.yaml`.
#[tauri::command]
pub fn write_project_config(approot: String, content: String) -> Result<()> {
    let config_path = resolve_project_config_path(&approot)?;
    fs::write(&config_path, content).map_err(|e| {
        DdevGuiError::CommandFailed(format!("Failed to write {}: {}", config_path.display(), e))
    })
}

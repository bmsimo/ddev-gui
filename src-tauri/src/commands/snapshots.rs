use crate::ddev::DdevExecutor;
use crate::error::{DdevGuiError, Result};
use crate::models::DdevProjectDetail;
use std::fs;
use std::path::{Path, PathBuf};

/// Strip ANSI escape sequences from a string.
fn strip_ansi(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut chars = s.chars();
    while let Some(c) = chars.next() {
        if c == '\x1b' {
            // Skip until we hit a letter (end of ANSI sequence)
            for c2 in chars.by_ref() {
                if c2.is_ascii_alphabetic() {
                    break;
                }
            }
        } else {
            out.push(c);
        }
    }
    out
}

fn strip_snapshot_extensions(name: &str) -> &str {
    name.strip_suffix(".tar.zst")
        .or_else(|| name.strip_suffix(".tar.gz"))
        .or_else(|| name.strip_suffix(".zst"))
        .or_else(|| name.strip_suffix(".gz"))
        .unwrap_or(name)
}

fn snapshot_name_matches(entry_name: &str, snapshot_name: &str) -> bool {
    if entry_name == snapshot_name {
        return true;
    }

    let base_name = strip_snapshot_extensions(entry_name);
    if base_name == snapshot_name {
        return true;
    }

    base_name
        .strip_prefix(snapshot_name)
        .is_some_and(|rest| rest.starts_with('-'))
}

fn resolve_snapshot_paths(snapshot_dir: &Path, snapshot_name: &str) -> Result<Vec<PathBuf>> {
    let entries = fs::read_dir(snapshot_dir).map_err(|err| {
        if err.kind() == std::io::ErrorKind::NotFound {
            DdevGuiError::CommandFailed(format!("Snapshot not found: {}", snapshot_name))
        } else {
            DdevGuiError::Io(err)
        }
    })?;

    let matches: Vec<PathBuf> = entries
        .filter_map(|entry| entry.ok())
        .filter_map(|entry| {
            let file_name = entry.file_name();
            let file_name = file_name.to_str()?;
            snapshot_name_matches(file_name, snapshot_name).then_some(entry.path())
        })
        .collect();

    if matches.is_empty() {
        Err(DdevGuiError::CommandFailed(format!(
            "Snapshot not found: {}",
            snapshot_name
        )))
    } else {
        Ok(matches)
    }
}

#[tauri::command]
pub async fn list_snapshots(name: String) -> Result<Vec<String>> {
    let output =
        DdevExecutor::run_action_async(vec!["snapshot".to_string(), "--list".to_string(), name])
            .await?;

    let snapshots: Vec<String> = output
        .lines()
        .filter(|l| l.contains('│'))
        .filter_map(|l| {
            // Split by │ (box-drawing pipe), take the first data cell (snapshot name)
            let cells: Vec<&str> = l.split('│').collect();
            if cells.len() >= 2 {
                let name = strip_ansi(cells[1]).trim().to_string();
                if !name.is_empty() && name != "SNAPSHOT" && !name.contains("No snapshots") {
                    return Some(name);
                }
            }
            None
        })
        .collect();

    Ok(snapshots)
}

#[tauri::command]
pub async fn create_snapshot(name: String, snapshot_name: Option<String>) -> Result<String> {
    match snapshot_name {
        Some(sn) => {
            DdevExecutor::run_action_async(vec![
                "snapshot".to_string(),
                name,
                "--name".to_string(),
                sn,
            ])
            .await
        }
        None => DdevExecutor::run_action_async(vec!["snapshot".to_string(), name]).await,
    }
}

#[tauri::command]
pub async fn restore_snapshot(name: String, snapshot_name: String) -> Result<String> {
    DdevExecutor::run_action_async(vec![
        "snapshot".to_string(),
        "restore".to_string(),
        snapshot_name,
        "--project".to_string(),
        name,
    ])
    .await
}

#[tauri::command]
pub async fn delete_snapshot(name: String, snapshot_name: String) -> Result<String> {
    if snapshot_name.trim().is_empty() {
        return Err(DdevGuiError::CommandFailed(
            "Snapshot name is required".to_string(),
        ));
    }

    if snapshot_name.contains('/') || snapshot_name.contains('\\') {
        return Err(DdevGuiError::CommandFailed(
            "Invalid snapshot name".to_string(),
        ));
    }

    let detail: DdevProjectDetail =
        DdevExecutor::run_json_async(vec!["describe".to_string(), name.clone()]).await?;
    let snapshot_dir = PathBuf::from(detail.approot)
        .join(".ddev")
        .join("db_snapshots");

    for snapshot_path in resolve_snapshot_paths(snapshot_dir.as_path(), &snapshot_name)? {
        let metadata = fs::symlink_metadata(&snapshot_path)?;
        if metadata.file_type().is_dir() {
            fs::remove_dir_all(&snapshot_path)?;
        } else {
            fs::remove_file(&snapshot_path)?;
        }
    }

    Ok(format!("Deleted snapshot: {}", snapshot_name))
}

#[cfg(test)]
mod tests {
    use super::snapshot_name_matches;

    #[test]
    fn matches_exact_snapshot_name() {
        assert!(snapshot_name_matches(
            "oryx-energies_20260309162412",
            "oryx-energies_20260309162412"
        ));
    }

    #[test]
    fn matches_mariadb_snapshot_artifact() {
        assert!(snapshot_name_matches(
            "oryx-energies_20260309162412-mariadb_11.8.zst",
            "oryx-energies_20260309162412"
        ));
    }

    #[test]
    fn matches_postgres_tar_snapshot_artifact() {
        assert!(snapshot_name_matches(
            "working-before-migration-postgres_17.tar.zst",
            "working-before-migration"
        ));
    }

    #[test]
    fn rejects_partial_prefix_match() {
        assert!(!snapshot_name_matches("foobar-mariadb_11.8.zst", "foo"));
    }
}

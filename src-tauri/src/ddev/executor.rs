use crate::error::{DdevGuiError, Result};
use crate::models::DdevJsonEnvelope;
use serde::de::DeserializeOwned;
use std::path::{Path, PathBuf};
use std::process::{Command, Output};
use std::sync::OnceLock;

static DDEV_PATH: OnceLock<String> = OnceLock::new();

pub struct DdevExecutor;

impl DdevExecutor {
    /// Resolve the ddev binary path once and cache it for the lifetime of the process.
    pub(crate) fn ddev_path() -> &'static str {
        DDEV_PATH.get_or_init(|| {
            let candidates = ["ddev", "/opt/homebrew/bin/ddev", "/usr/local/bin/ddev"];
            for candidate in candidates {
                if Command::new("which")
                    .arg(candidate)
                    .output()
                    .map(|o| o.status.success())
                    .unwrap_or(false)
                {
                    return candidate.to_string();
                }
            }
            "ddev".to_string()
        })
    }

    fn run_command(args: &[&str], current_dir: Option<&Path>) -> Result<Output> {
        let ddev = Self::ddev_path();
        let mut command = Command::new(ddev);
        command.args(args);

        if let Some(dir) = current_dir {
            command.current_dir(dir);
        }

        command.output().map_err(|e| {
            if e.kind() == std::io::ErrorKind::NotFound {
                DdevGuiError::DdevNotFound
            } else {
                DdevGuiError::Io(e)
            }
        })
    }

    fn blocking_task_failed(context: &str, err: impl std::fmt::Display) -> DdevGuiError {
        DdevGuiError::CommandFailed(format!("{}: {}", context, err))
    }

    /// Run `ddev <args> -j`, parse the JSON envelope, return the `raw` field.
    pub fn run_json<T: DeserializeOwned>(args: &[&str]) -> Result<T> {
        let mut cmd_args: Vec<&str> = args.to_vec();
        cmd_args.push("-j");

        let output = Self::run_command(&cmd_args, None)?;

        let stdout = String::from_utf8_lossy(&output.stdout);

        // DDEV may output multiple JSON lines; we want the last valid one
        // that contains a "raw" field
        let mut last_valid: Option<T> = None;
        for line in stdout.lines() {
            let line = line.trim();
            if line.is_empty() {
                continue;
            }
            if let Ok(envelope) = serde_json::from_str::<DdevJsonEnvelope<T>>(line) {
                last_valid = Some(envelope.raw);
            }
        }

        match last_valid {
            Some(raw) => Ok(raw),
            None => {
                if !output.status.success() {
                    let stderr = String::from_utf8_lossy(&output.stderr);
                    return Err(DdevGuiError::CommandFailed(format!(
                        "ddev {} failed: {}",
                        args.join(" "),
                        if stderr.is_empty() {
                            stdout.to_string()
                        } else {
                            stderr.to_string()
                        }
                    )));
                }
                Err(DdevGuiError::ParseError(format!(
                    "No valid JSON found in ddev {} output: {}",
                    args.join(" "),
                    stdout
                )))
            }
        }
    }

    /// Run `ddev <args>`, return stdout on success.
    pub fn run_action(args: &[&str]) -> Result<String> {
        Self::run_action_in_dir(args, None)
    }

    pub fn run_action_in_dir(args: &[&str], current_dir: Option<&Path>) -> Result<String> {
        let output = Self::run_command(args, current_dir)?;

        if output.status.success() {
            Ok(String::from_utf8_lossy(&output.stdout).to_string())
        } else {
            let stderr = String::from_utf8_lossy(&output.stderr);
            let stdout = String::from_utf8_lossy(&output.stdout);
            Err(DdevGuiError::CommandFailed(format!(
                "ddev {} failed: {}",
                args.join(" "),
                if stderr.is_empty() {
                    stdout.to_string()
                } else {
                    stderr.to_string()
                }
            )))
        }
    }

    pub async fn run_json_async<T>(args: Vec<String>) -> Result<T>
    where
        T: DeserializeOwned + Send + 'static,
    {
        tauri::async_runtime::spawn_blocking(move || {
            let refs: Vec<&str> = args.iter().map(String::as_str).collect();
            Self::run_json(&refs)
        })
        .await
        .map_err(|err| Self::blocking_task_failed("DDEV background task failed", err))?
    }

    pub async fn run_action_async(args: Vec<String>) -> Result<String> {
        tauri::async_runtime::spawn_blocking(move || {
            let refs: Vec<&str> = args.iter().map(String::as_str).collect();
            Self::run_action(&refs)
        })
        .await
        .map_err(|err| Self::blocking_task_failed("DDEV background task failed", err))?
    }

    pub async fn run_action_in_dir_async(
        args: Vec<String>,
        current_dir: PathBuf,
    ) -> Result<String> {
        tauri::async_runtime::spawn_blocking(move || {
            let refs: Vec<&str> = args.iter().map(String::as_str).collect();
            Self::run_action_in_dir(&refs, Some(current_dir.as_path()))
        })
        .await
        .map_err(|err| Self::blocking_task_failed("DDEV background task failed", err))?
    }
}

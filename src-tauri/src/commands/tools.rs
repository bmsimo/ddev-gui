use crate::ddev::DdevExecutor;
use crate::error::{DdevGuiError, Result};
use serde::Serialize;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize)]
pub struct ToolCommandResult {
    pub command: String,
    pub output: String,
}

fn tool_name(tool: &str) -> Result<&'static str> {
    match tool {
        "drush" => Ok("drush"),
        "wp" => Ok("wp"),
        "artisan" => Ok("artisan"),
        _ => Err(DdevGuiError::CommandFailed(format!(
            "Unsupported project tool: {}",
            tool
        ))),
    }
}

fn tool_args(command: &str) -> Result<Vec<String>> {
    if command.is_empty() {
        return Ok(vec!["--help".to_string()]);
    }

    let mut args = Vec::new();
    let mut current = String::new();
    let mut quote: Option<char> = None;
    let mut escape = false;

    for ch in command.chars() {
        if escape {
            current.push(ch);
            escape = false;
            continue;
        }

        match ch {
            '\\' => escape = true,
            '\'' | '"' => {
                if quote == Some(ch) {
                    quote = None;
                } else if quote.is_none() {
                    quote = Some(ch);
                } else {
                    current.push(ch);
                }
            }
            c if c.is_whitespace() && quote.is_none() => {
                if !current.is_empty() {
                    args.push(std::mem::take(&mut current));
                }
            }
            _ => current.push(ch),
        }
    }

    if escape || quote.is_some() {
        return Err(DdevGuiError::CommandFailed(format!(
            "Could not parse command arguments: {}",
            command
        )));
    }

    if !current.is_empty() {
        args.push(current);
    }

    if args.is_empty() {
        Ok(vec!["--help".to_string()])
    } else {
        Ok(args)
    }
}

#[derive(Debug, Clone, Serialize)]
pub struct CustomCommand {
    pub name: String,
    pub description: String,
}

#[tauri::command]
pub async fn list_custom_commands(approot: String) -> Result<Vec<CustomCommand>> {
    let commands_dir = PathBuf::from(&approot)
        .join(".ddev")
        .join("commands")
        .join("host");

    if !tokio::fs::try_exists(&commands_dir).await.unwrap_or(false) {
        return Ok(Vec::new());
    }

    let mut entries = tokio::fs::read_dir(&commands_dir)
        .await
        .map_err(crate::error::DdevGuiError::Io)?;

    let mut commands = Vec::new();
    while let Some(entry) = entries
        .next_entry()
        .await
        .map_err(crate::error::DdevGuiError::Io)?
    {
        let path = entry.path();

        let meta = match tokio::fs::metadata(&path).await {
            Ok(m) => m,
            Err(_) => continue,
        };
        if !meta.is_file() {
            continue;
        }

        let name = match path.file_name().and_then(|n| n.to_str()) {
            Some(n) => n.to_string(),
            None => continue,
        };

        // Skip hidden files, backups, and known non-command files
        if name.starts_with('.') || name.ends_with('~') {
            continue;
        }

        // Skip files with extensions that are clearly not executable scripts
        let non_script_extensions = ["txt", "md", "yaml", "yml", "json", "toml", "lock", "log"];
        if let Some(ext) = path.extension().and_then(|e| e.to_str()) {
            if non_script_extensions.contains(&ext.to_lowercase().as_str()) {
                continue;
            }
        }

        // On Unix: require the file to have the executable bit set
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            if meta.permissions().mode() & 0o111 == 0 {
                continue;
            }
        }

        let description = extract_command_description(&path).await.unwrap_or_default();
        commands.push(CustomCommand { name, description });
    }

    commands.sort_by(|a, b| a.name.cmp(&b.name));
    Ok(commands)
}

async fn extract_command_description(path: &std::path::Path) -> Option<String> {
    use tokio::io::AsyncReadExt;
    let mut file = tokio::fs::File::open(path).await.ok()?;
    let mut buf = vec![0u8; 4096];
    let n = file.read(&mut buf).await.ok()?;
    let content = String::from_utf8_lossy(&buf[..n]);
    for line in content.lines() {
        let trimmed = line.trim().trim_start_matches('#').trim();
        if let Some(rest) = trimmed.strip_prefix("Description:") {
            let desc = rest.trim();
            if !desc.is_empty() {
                return Some(desc.to_string());
            }
        }
    }
    None
}

#[tauri::command]
pub async fn run_custom_command(
    approot: String,
    name: String,
    args: String,
) -> Result<ToolCommandResult> {
    // Validate command name (no path traversal)
    if name.contains('/') || name.contains('\\') || name.contains("..") {
        return Err(DdevGuiError::CommandFailed(
            "Invalid command name".to_string(),
        ));
    }

    let mut cmd_args = vec![name.clone()];
    let trimmed_args = args.trim();
    if !trimmed_args.is_empty() {
        cmd_args.extend(tool_args(trimmed_args)?);
    }

    let output = DdevExecutor::run_action_in_dir_async(cmd_args, PathBuf::from(approot)).await?;

    Ok(ToolCommandResult {
        command: if trimmed_args.is_empty() {
            format!("ddev {}", name)
        } else {
            format!("ddev {} {}", name, trimmed_args)
        },
        output: output.trim().to_string(),
    })
}

#[tauri::command]
pub async fn exec_command(
    approot: String,
    command: String,
    service: Option<String>,
) -> Result<ToolCommandResult> {
    let trimmed = command.trim();
    if trimmed.is_empty() {
        return Err(DdevGuiError::CommandFailed(
            "No command specified".to_string(),
        ));
    }

    let mut args = vec!["exec".to_string()];
    if let Some(svc) = &service {
        if !svc.is_empty() && svc != "web" {
            args.push("--service".to_string());
            args.push(svc.clone());
        }
    }
    args.extend(tool_args(trimmed)?);

    let svc_label = service
        .as_deref()
        .filter(|s| !s.is_empty())
        .unwrap_or("web");
    let output = DdevExecutor::run_action_in_dir_async(args, PathBuf::from(approot)).await?;

    Ok(ToolCommandResult {
        command: format!(
            "ddev exec{} {}",
            if svc_label != "web" {
                format!(" --service {}", svc_label)
            } else {
                String::new()
            },
            trimmed
        ),
        output: output.trim().to_string(),
    })
}

#[tauri::command]
pub async fn run_project_tool(
    approot: String,
    tool: String,
    command: String,
) -> Result<ToolCommandResult> {
    let trimmed_command = command.trim();
    let tool_name = tool_name(&tool)?;
    let mut args = vec![tool_name.to_string()];
    args.extend(tool_args(trimmed_command)?);
    let output = DdevExecutor::run_action_in_dir_async(args, PathBuf::from(approot)).await?;

    Ok(ToolCommandResult {
        command: if trimmed_command.is_empty() {
            format!("ddev {} --help", tool_name)
        } else {
            format!("ddev {} {}", tool_name, trimmed_command)
        },
        output: output.trim().to_string(),
    })
}

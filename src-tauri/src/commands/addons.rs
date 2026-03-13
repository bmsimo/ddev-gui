use crate::ddev::executor::DdevExecutor;
use crate::error::Result;
use serde::{Deserialize, Deserializer, Serialize};

/// Deserialize tag_name which can be a string, number, or null in the API.
fn deserialize_tag_name<'de, D: Deserializer<'de>>(
    d: D,
) -> std::result::Result<Option<String>, D::Error> {
    let value: Option<serde_json::Value> = Option::deserialize(d)?;
    Ok(value.map(|v| match v {
        serde_json::Value::String(s) => s,
        other => other.to_string(),
    }))
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DdevAddon {
    pub title: String,
    pub github_url: String,
    pub description: String,
    pub user: String,
    pub repo: String,
    #[serde(default, deserialize_with = "deserialize_tag_name")]
    pub tag_name: Option<String>,
    #[serde(default)]
    pub dependencies: Vec<String>,
    #[serde(rename = "type")]
    pub addon_type: String,
    #[serde(default)]
    pub stars: u32,
}

#[derive(Debug, Deserialize)]
struct AddonsResponse {
    addons: Vec<DdevAddon>,
}

#[derive(Debug, Clone, Serialize)]
pub struct InstalledAddon {
    pub name: String,
}

/// Strip ANSI escape sequences from a string.
fn strip_ansi(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut chars = s.chars();
    while let Some(c) = chars.next() {
        if c == '\x1b' {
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

fn parse_installed_addons(output: &str) -> Vec<InstalledAddon> {
    output
        .lines()
        .filter_map(|line| {
            let clean = strip_ansi(line).trim().to_string();
            let delimiter = if clean.contains('│') {
                '│'
            } else if clean.contains('|') {
                '|'
            } else {
                return None;
            };

            let cells: Vec<&str> = clean.split(delimiter).collect();
            if cells.len() < 2 {
                return None;
            }

            let name = cells[1].trim();
            if name.is_empty()
                || name == "ADD-ON"
                || name == "ADDON"
                || !name.chars().any(|c| c.is_alphanumeric())
                || name.contains("No registered")
                || name.contains("no registered")
                || name.contains("not found")
            {
                return None;
            }

            Some(InstalledAddon {
                name: name.to_string(),
            })
        })
        .collect()
}

/// Fetch the list of available addons from the DDEV addons registry.
#[tauri::command]
pub async fn list_available_addons() -> Result<Vec<DdevAddon>> {
    let client = reqwest::Client::new();
    let resp = client
        .get("https://addons.ddev.com/addons.json")
        .header("Accept", "application/json")
        .send()
        .await
        .map_err(|e| {
            crate::error::DdevGuiError::CommandFailed(format!("Failed to fetch addons list: {}", e))
        })?;
    let text = resp.text().await.map_err(|e| {
        crate::error::DdevGuiError::ParseError(format!("Failed to read response body: {}", e))
    })?;
    let data: AddonsResponse = serde_json::from_str(&text).map_err(|e| {
        crate::error::DdevGuiError::ParseError(format!("Failed to parse addons JSON: {}", e))
    })?;
    Ok(data.addons)
}

/// List addons installed in a project.
#[tauri::command]
pub async fn list_installed_addons(name: String) -> Result<Vec<InstalledAddon>> {
    let output = DdevExecutor::run_action_async(vec![
        "add-on".into(),
        "list".into(),
        "--installed".into(),
        format!("--project={}", name),
    ])
    .await?;

    Ok(parse_installed_addons(&output))
}

/// Install an addon into a project.
#[tauri::command]
pub async fn install_addon(name: String, addon: String) -> Result<String> {
    DdevExecutor::run_action_async(vec![
        "add-on".into(),
        "get".into(),
        addon,
        format!("--project={}", name),
    ])
    .await
}

/// Remove an addon from a project.
#[tauri::command]
pub async fn remove_addon(name: String, addon: String) -> Result<String> {
    DdevExecutor::run_action_async(vec![
        "add-on".into(),
        "remove".into(),
        addon,
        format!("--project={}", name),
    ])
    .await
}

#[cfg(test)]
mod tests {
    use super::parse_installed_addons;

    #[test]
    fn parses_unicode_table_output_and_skips_header() {
        let output = "\
Installed add-ons for project\n\
│ ADD-ON                     │ CREATED              │\n\
│ drud/ddev-host-db-port     │ 2026-03-10T12:00:00Z │\n\
│ ddev/ddev-redis            │ 2026-03-10T12:01:00Z │\n";

        let addons = parse_installed_addons(output);

        assert_eq!(addons.len(), 2);
        assert_eq!(addons[0].name, "drud/ddev-host-db-port");
        assert_eq!(addons[1].name, "ddev/ddev-redis");
    }

    #[test]
    fn parses_ascii_table_output_and_strips_ansi_sequences() {
        let output = "\
\u{1b}[0m| ADD-ON | CREATED |\u{1b}[0m\n\
\u{1b}[32m| my-org/ddev-solr | 2026-03-10 |\u{1b}[0m\n\
| another/addon | 2026-03-11 |\n";

        let addons = parse_installed_addons(output);

        assert_eq!(addons.len(), 2);
        assert_eq!(addons[0].name, "my-org/ddev-solr");
        assert_eq!(addons[1].name, "another/addon");
    }

    #[test]
    fn skips_empty_separator_and_no_results_rows() {
        let output = "\
|--------|---------|\n\
| No registered add-ons found | |\n\
|        |         |\n";

        let addons = parse_installed_addons(output);

        assert!(addons.is_empty());
    }
}

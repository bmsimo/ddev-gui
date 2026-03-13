use serde::{Deserialize, Serialize};

/// Wraps all DDEV JSON output: { level, msg, raw, time }
#[derive(Debug, Deserialize, Serialize)]
pub struct DdevJsonEnvelope<T> {
    pub level: Option<String>,
    pub msg: Option<String>,
    pub raw: T,
    #[serde(default)]
    pub time: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum ProjectStatus {
    Running,
    Stopped,
    Paused,
    #[serde(other)]
    Unknown,
}

impl std::fmt::Display for ProjectStatus {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            ProjectStatus::Running => write!(f, "running"),
            ProjectStatus::Stopped => write!(f, "stopped"),
            ProjectStatus::Paused => write!(f, "paused"),
            ProjectStatus::Unknown => write!(f, "unknown"),
        }
    }
}

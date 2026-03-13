use super::common::ProjectStatus;
use serde::{Deserialize, Serialize};

/// Represents a DDEV project from `ddev list -j`
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DdevProject {
    pub name: String,
    pub status: ProjectStatus,
    #[serde(default)]
    pub status_desc: String,
    #[serde(default, alias = "type")]
    pub project_type: String,
    #[serde(default)]
    pub approot: String,
    #[serde(default)]
    pub primary_url: String,
    #[serde(default)]
    pub httpurl: String,
    #[serde(default)]
    pub httpsurl: String,
    #[serde(default)]
    pub mailpit_url: String,
    #[serde(default)]
    pub router: String,
    #[serde(default)]
    pub shortroot: String,
    #[serde(default)]
    pub nodejs_version: String,
}

use super::common::ProjectStatus;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Detailed project info from `ddev describe <name> -j`
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DdevProjectDetail {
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
    pub php_version: String,
    #[serde(default)]
    pub webserver_type: String,
    #[serde(default)]
    pub router: String,
    #[serde(default)]
    pub nodejs_version: String,
    #[serde(default)]
    pub database_type: String,
    #[serde(default)]
    pub xdebug_enabled: bool,
    #[serde(default)]
    pub dbinfo: Option<DbInfo>,
    #[serde(default)]
    pub urls: Vec<String>,
    #[serde(default)]
    pub services: HashMap<String, ServiceInfo>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DbInfo {
    #[serde(default)]
    pub database_type: String,
    #[serde(default)]
    pub dbname: String,
    #[serde(default)]
    pub host: String,
    #[serde(default)]
    pub username: String,
    #[serde(default)]
    pub password: String,
    #[serde(default)]
    pub port: i64,
    #[serde(default)]
    pub published_port: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ServiceInfo {
    #[serde(default)]
    pub status: String,
    #[serde(default)]
    pub short_name: String,
    #[serde(default)]
    pub full_name: String,
    #[serde(default)]
    pub image: String,
    #[serde(default)]
    pub http_ports: Vec<PortMapping>,
    #[serde(default)]
    pub https_ports: Vec<PortMapping>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PortMapping {
    #[serde(default)]
    pub host_port: i64,
    #[serde(default)]
    pub container_port: i64,
}

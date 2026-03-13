use std::sync::Arc;
use tokio::process::Child;
use tokio::sync::Mutex;

use serde::Serialize;

pub type SharedChild = Arc<Mutex<Option<Child>>>;
pub type SharedLogChild = SharedChild;
pub type SharedShareChild = SharedChild;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ShareSessionStatus {
    pub project_name: String,
    pub provider: String,
    pub url: Option<String>,
    pub is_running: bool,
}

pub type SharedProviderChild = SharedChild;

pub struct AppState {
    pub active_log_stream: Mutex<Option<SharedLogChild>>,
    pub active_share_stream: Mutex<Option<SharedShareChild>>,
    pub active_share_status: Mutex<Option<ShareSessionStatus>>,
    pub active_provider_sync: Mutex<Option<SharedProviderChild>>,
}

impl AppState {
    pub fn new() -> Self {
        Self {
            active_log_stream: Mutex::new(None),
            active_share_stream: Mutex::new(None),
            active_share_status: Mutex::new(None),
            active_provider_sync: Mutex::new(None),
        }
    }
}

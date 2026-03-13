use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DdevSnapshot {
    pub name: String,
    #[serde(default)]
    pub date: String,
}

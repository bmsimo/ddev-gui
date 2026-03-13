use serde::Serialize;

#[derive(Debug, thiserror::Error)]
pub enum DdevGuiError {
    #[error("DDEV command failed: {0}")]
    CommandFailed(String),

    #[error("Failed to parse DDEV output: {0}")]
    ParseError(String),

    #[error("DDEV not found. Please install DDEV first.")]
    DdevNotFound,

    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),

    #[error("JSON error: {0}")]
    Json(#[from] serde_json::Error),
}

impl Serialize for DdevGuiError {
    fn serialize<S>(&self, serializer: S) -> std::result::Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        serializer.serialize_str(&self.to_string())
    }
}

pub type Result<T> = std::result::Result<T, DdevGuiError>;

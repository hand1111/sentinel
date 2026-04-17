use std::fmt;

/// CLI-specific error types wrapping program and transport errors.
#[derive(Debug)]
pub enum CliError {
    /// Configuration error (missing keypair, invalid RPC URL, etc.)
    Config(String),
    /// RPC transport error
    Rpc(String),
    /// On-chain program error
    Program(String),
    /// Account not found
    NotFound(String),
    /// Serialization/deserialization error
    Serde(String),
    /// IO error
    Io(std::io::Error),
}

impl fmt::Display for CliError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            CliError::Config(msg) => write!(f, "Configuration error: {}", msg),
            CliError::Rpc(msg) => write!(f, "RPC error: {}", msg),
            CliError::Program(msg) => write!(f, "Program error: {}", msg),
            CliError::NotFound(msg) => write!(f, "Not found: {}", msg),
            CliError::Serde(msg) => write!(f, "Serialization error: {}", msg),
            CliError::Io(err) => write!(f, "IO error: {}", err),
        }
    }
}

impl std::error::Error for CliError {}

impl From<std::io::Error> for CliError {
    fn from(err: std::io::Error) -> Self {
        CliError::Io(err)
    }
}

impl From<solana_client::client_error::ClientError> for CliError {
    fn from(err: solana_client::client_error::ClientError) -> Self {
        CliError::Rpc(err.to_string())
    }
}

impl From<serde_json::Error> for CliError {
    fn from(err: serde_json::Error) -> Self {
        CliError::Serde(err.to_string())
    }
}

/// Convenience type alias for CLI results.
pub type CliResult<T> = std::result::Result<T, CliError>;

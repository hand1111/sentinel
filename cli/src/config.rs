use solana_client::rpc_client::RpcClient;
use solana_sdk::commitment_config::CommitmentConfig;
use solana_sdk::pubkey::Pubkey;
use solana_sdk::signature::Keypair;
use solana_sdk::signer::Signer;
use std::fs;
use std::str::FromStr;

use crate::error::{CliError, CliResult};

/// SENTINEL program ID on devnet/mainnet.
pub const SENTINEL_PROGRAM_ID: &str = "7usDJL9mqBuhSJXmtZM2GoFHtWTEqccJJTXYLTxyGtkh";

/// CLI configuration resolved from args, env vars, and defaults.
pub struct CliConfig {
    pub rpc_url: String,
    pub keypair: Keypair,
    pub program_id: Pubkey,
}

impl CliConfig {
    /// Load configuration from CLI args and environment.
    /// Falls back to Solana CLI defaults (~/.config/solana/).
    pub fn load(rpc_url: Option<String>, keypair_path: Option<String>) -> CliResult<Self> {
        let rpc_url = rpc_url.unwrap_or_else(|| {
            std::env::var("SOLANA_RPC_URL")
                .unwrap_or_else(|_| "https://api.devnet.solana.com".to_string())
        });

        let keypair_path = keypair_path.unwrap_or_else(|| {
            std::env::var("SOLANA_KEYPAIR_PATH").unwrap_or_else(|_| {
                let home = if cfg!(target_os = "windows") {
                    std::env::var("USERPROFILE").unwrap_or_default()
                } else {
                    std::env::var("HOME").unwrap_or_default()
                };
                let mut path = std::path::PathBuf::from(home);
                path.push(".config");
                path.push("solana");
                path.push("id.json");
                path.to_string_lossy().to_string()
            })
        });

        let keypair = load_keypair(&keypair_path)?;

        let program_id = Pubkey::from_str(SENTINEL_PROGRAM_ID)
            .map_err(|e| CliError::Config(format!("Invalid SENTINEL program ID: {}", e)))?;

        Ok(Self {
            rpc_url,
            keypair,
            program_id,
        })
    }

    /// Create an RPC client with confirmed commitment.
    pub fn rpc_client(&self) -> RpcClient {
        RpcClient::new_with_commitment(&self.rpc_url, CommitmentConfig::confirmed())
    }

    /// Get the authority pubkey from the loaded keypair.
    pub fn authority(&self) -> Pubkey {
        self.keypair.pubkey()
    }
}

/// Load a Solana keypair from a JSON file.
fn load_keypair(path: &str) -> CliResult<Keypair> {
    let data = fs::read_to_string(path)
        .map_err(|e| CliError::Config(format!("Cannot read keypair file {}: {}", path, e)))?;
    let bytes: Vec<u8> = serde_json::from_str(&data)
        .map_err(|e| CliError::Config(format!("Invalid keypair JSON format: {}", e)))?;
    Keypair::from_bytes(&bytes)
        .map_err(|e| CliError::Config(format!("Invalid keypair bytes: {}", e)))
}

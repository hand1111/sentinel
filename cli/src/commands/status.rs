use clap::Args;
use solana_sdk::pubkey::Pubkey;
use std::str::FromStr;

use crate::config::CliConfig;
use crate::display;
use crate::error::{CliError, CliResult};
use crate::OutputFormat;

#[derive(Args)]
pub struct StatusArgs {
    /// Public key of the protected program
    #[arg(long)]
    pub protected_program: String,
}

pub async fn execute(cfg: &CliConfig, args: StatusArgs, output: OutputFormat) -> CliResult<()> {
    let protected_program = Pubkey::from_str(&args.protected_program)
        .map_err(|e| CliError::Config(format!("Invalid protected program key: {}", e)))?;

    let (config_pda, _bump) = Pubkey::find_program_address(
        &[b"sentinel", protected_program.as_ref()],
        &cfg.program_id,
    );

    let rpc = cfg.rpc_client();
    let account = rpc.get_account(&config_pda)
        .map_err(|_| CliError::NotFound(format!(
            "No SENTINEL config found for program {}",
            protected_program
        )))?;

    let data = account.data;
    if data.len() < 8 {
        return Err(CliError::Serde("Account data too short".into()));
    }

    // Deserialize the SentinelConfig account data (skip 8-byte discriminator).
    let mut offset = 8usize;

    let authority = Pubkey::try_from(&data[offset..offset + 32])
        .map_err(|_| CliError::Serde("Invalid authority pubkey".into()))?;
    offset += 32;

    let prot_prog = Pubkey::try_from(&data[offset..offset + 32])
        .map_err(|_| CliError::Serde("Invalid protected program pubkey".into()))?;
    offset += 32;

    let status = data[offset];
    offset += 1;

    // RateLimitParams
    let window_seconds = u32::from_le_bytes(data[offset..offset + 4].try_into().unwrap());
    let max_pct_per_wallet_bps = u16::from_le_bytes(data[offset + 4..offset + 6].try_into().unwrap());
    let max_pct_per_tx_bps = u16::from_le_bytes(data[offset + 6..offset + 8].try_into().unwrap());
    offset += 8;

    // BreakerParams
    let tvl_drop_bps = u16::from_le_bytes(data[offset..offset + 2].try_into().unwrap());
    let tvl_window_seconds = u32::from_le_bytes(data[offset + 2..offset + 6].try_into().unwrap());
    let price_deviation_bps = u16::from_le_bytes(data[offset + 6..offset + 8].try_into().unwrap());
    let concurrent_large = data[offset + 8];
    offset += 9;

    // Skip tvl_snapshots (16 * 24 bytes)
    offset += 16 * 24;

    let snapshot_head = data[offset];
    offset += 1;

    let trip_count = u32::from_le_bytes(data[offset..offset + 4].try_into().unwrap());
    offset += 4;

    let last_trip_slot = u64::from_le_bytes(data[offset..offset + 8].try_into().unwrap());
    offset += 8;

    let total_protected_value = u64::from_le_bytes(data[offset..offset + 8].try_into().unwrap());

    match output {
        OutputFormat::Text => {
            display::print_config_summary(
                &config_pda,
                &authority,
                &prot_prog,
                status,
                trip_count,
                total_protected_value,
                window_seconds,
                max_pct_per_wallet_bps,
                max_pct_per_tx_bps,
                tvl_drop_bps,
                tvl_window_seconds,
                price_deviation_bps,
                concurrent_large,
                snapshot_head,
                last_trip_slot,
            );
        }
        OutputFormat::Json => {
            let output = serde_json::json!({
                "config": config_pda.to_string(),
                "authority": authority.to_string(),
                "protectedProgram": prot_prog.to_string(),
                "status": display::format_status(status),
                "statusCode": status,
                "rateLimit": {
                    "windowSeconds": window_seconds,
                    "maxPctPerWalletBps": max_pct_per_wallet_bps,
                    "maxPctPerTxBps": max_pct_per_tx_bps,
                },
                "breaker": {
                    "tvlDropBps": tvl_drop_bps,
                    "tvlWindowSeconds": tvl_window_seconds,
                    "priceDeviationBps": price_deviation_bps,
                    "concurrentLargeWithdrawals": concurrent_large,
                },
                "tripCount": trip_count,
                "lastTripSlot": last_trip_slot,
                "totalProtectedValue": total_protected_value,
                "snapshotHead": snapshot_head,
            });
            println!("{}", serde_json::to_string_pretty(&output)?);
        }
    }

    Ok(())
}

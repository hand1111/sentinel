use clap::Args;
use solana_sdk::pubkey::Pubkey;
use solana_sdk::signer::Signer;
use solana_sdk::transaction::Transaction;
use solana_sdk::instruction::{AccountMeta, Instruction};
use std::str::FromStr;

use crate::config::CliConfig;
use crate::display;
use crate::error::{CliError, CliResult};
use crate::OutputFormat;

#[derive(Args)]
pub struct ConfigArgs {
    /// Public key of the protected program
    #[arg(long)]
    pub protected_program: String,

    /// Rate limit window in seconds
    #[arg(long)]
    pub window_seconds: Option<u32>,

    /// Max withdrawal per wallet per window in bps
    #[arg(long)]
    pub max_per_wallet_bps: Option<u16>,

    /// Max withdrawal per transaction in bps
    #[arg(long)]
    pub max_per_tx_bps: Option<u16>,

    /// TVL drop threshold to trip breaker in bps
    #[arg(long)]
    pub tvl_drop_bps: Option<u16>,

    /// TVL observation window in seconds
    #[arg(long)]
    pub tvl_window_seconds: Option<u32>,

    /// Price deviation threshold in bps
    #[arg(long)]
    pub price_deviation_bps: Option<u16>,

    /// Concurrent large withdrawal count
    #[arg(long)]
    pub concurrent_large: Option<u8>,
}

pub async fn execute(cfg: &CliConfig, args: ConfigArgs, output: OutputFormat) -> CliResult<()> {
    let protected_program = Pubkey::from_str(&args.protected_program)
        .map_err(|e| CliError::Config(format!("Invalid protected program key: {}", e)))?;

    let (config_pda, _bump) = Pubkey::find_program_address(
        &[b"sentinel", protected_program.as_ref()],
        &cfg.program_id,
    );

    let rpc = cfg.rpc_client();

    // Fetch current config to fill in unchanged fields
    let account = rpc.get_account(&config_pda)
        .map_err(|_| CliError::NotFound(format!(
            "No SENTINEL config found for program {}",
            protected_program
        )))?;

    let data = account.data;
    if data.len() < 8 + 32 + 32 + 1 + 8 + 9 {
        return Err(CliError::Serde("Account data too short".into()));
    }

    // Read existing rate limit params (offset: 8 + 32 + 32 + 1 = 73)
    let rl_offset = 73usize;
    let cur_window = u32::from_le_bytes(data[rl_offset..rl_offset + 4].try_into().unwrap());
    let cur_wallet_bps = u16::from_le_bytes(data[rl_offset + 4..rl_offset + 6].try_into().unwrap());
    let cur_tx_bps = u16::from_le_bytes(data[rl_offset + 6..rl_offset + 8].try_into().unwrap());

    // Read existing breaker params (offset: 73 + 8 = 81)
    let br_offset = 81usize;
    let cur_tvl_drop = u16::from_le_bytes(data[br_offset..br_offset + 2].try_into().unwrap());
    let cur_tvl_window = u32::from_le_bytes(data[br_offset + 2..br_offset + 6].try_into().unwrap());
    let cur_price_dev = u16::from_le_bytes(data[br_offset + 6..br_offset + 8].try_into().unwrap());
    let cur_concurrent = data[br_offset + 8];

    let has_rate_changes = args.window_seconds.is_some()
        || args.max_per_wallet_bps.is_some()
        || args.max_per_tx_bps.is_some();

    let has_breaker_changes = args.tvl_drop_bps.is_some()
        || args.tvl_window_seconds.is_some()
        || args.price_deviation_bps.is_some()
        || args.concurrent_large.is_some();

    // Build instruction data: discriminator + Option<RateLimitParams> + Option<BreakerParams>
    // update_config discriminator
    let discriminator: [u8; 8] = [29, 158, 252, 191, 10, 83, 219, 99];
    let mut ix_data = Vec::with_capacity(64);
    ix_data.extend_from_slice(&discriminator);

    // Option<RateLimitParams>
    if has_rate_changes {
        ix_data.push(1); // Some
        let w = args.window_seconds.unwrap_or(cur_window);
        let wp = args.max_per_wallet_bps.unwrap_or(cur_wallet_bps);
        let tp = args.max_per_tx_bps.unwrap_or(cur_tx_bps);
        ix_data.extend_from_slice(&w.to_le_bytes());
        ix_data.extend_from_slice(&wp.to_le_bytes());
        ix_data.extend_from_slice(&tp.to_le_bytes());
    } else {
        ix_data.push(0); // None
    }

    // Option<BreakerParams>
    if has_breaker_changes {
        ix_data.push(1); // Some
        let td = args.tvl_drop_bps.unwrap_or(cur_tvl_drop);
        let tw = args.tvl_window_seconds.unwrap_or(cur_tvl_window);
        let pd = args.price_deviation_bps.unwrap_or(cur_price_dev);
        let cl = args.concurrent_large.unwrap_or(cur_concurrent);
        ix_data.extend_from_slice(&td.to_le_bytes());
        ix_data.extend_from_slice(&tw.to_le_bytes());
        ix_data.extend_from_slice(&pd.to_le_bytes());
        ix_data.push(cl);
    } else {
        ix_data.push(0); // None
    }

    let ix = Instruction::new_with_bytes(
        cfg.program_id,
        &ix_data,
        vec![
            AccountMeta::new_readonly(cfg.authority(), true),
            AccountMeta::new(config_pda, false),
        ],
    );

    let blockhash = rpc.get_latest_blockhash()
        .map_err(|e| CliError::Rpc(e.to_string()))?;

    let tx = Transaction::new_signed_with_payer(
        &[ix],
        Some(&cfg.authority()),
        &[&cfg.keypair],
        blockhash,
    );

    let sig = rpc.send_and_confirm_transaction(&tx)
        .map_err(|e| CliError::Program(e.to_string()))?;

    let new_window = args.window_seconds.unwrap_or(cur_window);
    let new_wallet = args.max_per_wallet_bps.unwrap_or(cur_wallet_bps);
    let new_tx = args.max_per_tx_bps.unwrap_or(cur_tx_bps);
    let new_tvl_drop = args.tvl_drop_bps.unwrap_or(cur_tvl_drop);
    let new_tvl_window = args.tvl_window_seconds.unwrap_or(cur_tvl_window);
    let new_price_dev = args.price_deviation_bps.unwrap_or(cur_price_dev);
    let new_concurrent = args.concurrent_large.unwrap_or(cur_concurrent);

    match output {
        OutputFormat::Text => {
            display::print_header("Config Updated");
            display::print_field("Config PDA", &config_pda.to_string());
            display::print_field("Signature", &sig.to_string());
            if has_rate_changes {
                display::print_header("Rate Limit (updated)");
                display::print_field("Window", &format!("{}s", new_window));
                display::print_field("Max Per Wallet", &display::format_bps(new_wallet));
                display::print_field("Max Per Tx", &display::format_bps(new_tx));
            }
            if has_breaker_changes {
                display::print_header("Breaker (updated)");
                display::print_field("TVL Drop Threshold", &display::format_bps(new_tvl_drop));
                display::print_field("TVL Window", &format!("{}s", new_tvl_window));
                display::print_field("Price Deviation", &display::format_bps(new_price_dev));
                display::print_field("Concurrent Large WDs", &new_concurrent.to_string());
            }
            println!();
        }
        OutputFormat::Json => {
            let output = serde_json::json!({
                "config": config_pda.to_string(),
                "signature": sig.to_string(),
                "rateLimit": {
                    "windowSeconds": new_window,
                    "maxPctPerWalletBps": new_wallet,
                    "maxPctPerTxBps": new_tx,
                },
                "breaker": {
                    "tvlDropBps": new_tvl_drop,
                    "tvlWindowSeconds": new_tvl_window,
                    "priceDeviationBps": new_price_dev,
                    "concurrentLargeWithdrawals": new_concurrent,
                },
            });
            println!("{}", serde_json::to_string_pretty(&output)?);
        }
    }

    Ok(())
}

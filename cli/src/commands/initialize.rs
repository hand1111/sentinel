use clap::Args;
use solana_sdk::pubkey::Pubkey;
use solana_sdk::signer::Signer;
use solana_sdk::system_program;
use solana_sdk::transaction::Transaction;
use solana_sdk::instruction::{AccountMeta, Instruction};
use std::str::FromStr;

use crate::config::CliConfig;
use crate::display;
use crate::error::{CliError, CliResult};
use crate::OutputFormat;

#[derive(Args)]
pub struct InitializeArgs {
    /// Public key of the program to protect
    #[arg(long)]
    pub protected_program: String,

    /// Rate limit window in seconds (default: 600)
    #[arg(long, default_value = "600")]
    pub window_seconds: u32,

    /// Max withdrawal per wallet per window in bps (default: 200)
    #[arg(long, default_value = "200")]
    pub max_per_wallet_bps: u16,

    /// Max withdrawal per transaction in bps (default: 1000)
    #[arg(long, default_value = "1000")]
    pub max_per_tx_bps: u16,

    /// TVL drop threshold to trip breaker in bps (default: 1500)
    #[arg(long, default_value = "1500")]
    pub tvl_drop_bps: u16,

    /// TVL observation window in seconds (default: 600)
    #[arg(long, default_value = "600")]
    pub tvl_window_seconds: u32,

    /// Price deviation threshold in bps (default: 2000)
    #[arg(long, default_value = "2000")]
    pub price_deviation_bps: u16,

    /// Concurrent large withdrawal count (default: 3)
    #[arg(long, default_value = "3")]
    pub concurrent_large: u8,
}

pub async fn execute(cfg: &CliConfig, args: InitializeArgs, output: OutputFormat) -> CliResult<()> {
    let protected_program = Pubkey::from_str(&args.protected_program)
        .map_err(|e| CliError::Config(format!("Invalid protected program key: {}", e)))?;

    let (config_pda, _bump) = Pubkey::find_program_address(
        &[b"sentinel", protected_program.as_ref()],
        &cfg.program_id,
    );

    let rpc = cfg.rpc_client();

    // Build instruction data: discriminator + protected_program + Option<RateLimitParams> + Option<BreakerParams>
    let discriminator: [u8; 8] = [175, 175, 109, 31, 13, 152, 155, 237];
    let mut data = Vec::with_capacity(128);
    data.extend_from_slice(&discriminator);
    data.extend_from_slice(protected_program.as_ref());

    // Some(RateLimitParams)
    data.push(1); // Some
    data.extend_from_slice(&args.window_seconds.to_le_bytes());
    data.extend_from_slice(&args.max_per_wallet_bps.to_le_bytes());
    data.extend_from_slice(&args.max_per_tx_bps.to_le_bytes());

    // Some(BreakerParams)
    data.push(1); // Some
    data.extend_from_slice(&args.tvl_drop_bps.to_le_bytes());
    data.extend_from_slice(&args.tvl_window_seconds.to_le_bytes());
    data.extend_from_slice(&args.price_deviation_bps.to_le_bytes());
    data.push(args.concurrent_large);

    let ix = Instruction::new_with_bytes(
        cfg.program_id,
        &data,
        vec![
            AccountMeta::new(cfg.authority(), true),
            AccountMeta::new(config_pda, false),
            AccountMeta::new_readonly(system_program::id(), false),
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

    match output {
        OutputFormat::Text => {
            display::print_header("Initialized SENTINEL Config");
            display::print_field("Config PDA", &config_pda.to_string());
            display::print_field("Protected Program", &protected_program.to_string());
            display::print_field("Authority", &cfg.authority().to_string());
            display::print_field("Signature", &sig.to_string());
            println!();
        }
        OutputFormat::Json => {
            let output = serde_json::json!({
                "config": config_pda.to_string(),
                "protectedProgram": protected_program.to_string(),
                "authority": cfg.authority().to_string(),
                "signature": sig.to_string(),
            });
            println!("{}", serde_json::to_string_pretty(&output)?);
        }
    }

    Ok(())
}

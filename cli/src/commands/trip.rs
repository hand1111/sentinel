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
pub struct TripArgs {
    /// Public key of the protected program
    #[arg(long)]
    pub protected_program: String,

    /// Current TVL in lamports
    #[arg(long)]
    pub current_tvl: u64,

    /// Reason for tripping the breaker
    #[arg(long)]
    pub reason: String,
}

pub async fn execute(cfg: &CliConfig, args: TripArgs, output: OutputFormat) -> CliResult<()> {
    let protected_program = Pubkey::from_str(&args.protected_program)
        .map_err(|e| CliError::Config(format!("Invalid protected program key: {}", e)))?;

    let (config_pda, _bump) = Pubkey::find_program_address(
        &[b"sentinel", protected_program.as_ref()],
        &cfg.program_id,
    );

    let rpc = cfg.rpc_client();

    // Build instruction data: discriminator + current_tvl (u64) + reason (string: 4-byte len + bytes)
    let discriminator: [u8; 8] = [146, 72, 19, 165, 156, 28, 138, 164];
    let reason_bytes = args.reason.as_bytes();
    let mut data = Vec::with_capacity(8 + 8 + 4 + reason_bytes.len());
    data.extend_from_slice(&discriminator);
    data.extend_from_slice(&args.current_tvl.to_le_bytes());
    data.extend_from_slice(&(reason_bytes.len() as u32).to_le_bytes());
    data.extend_from_slice(reason_bytes);

    let ix = Instruction::new_with_bytes(
        cfg.program_id,
        &data,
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

    match output {
        OutputFormat::Text => {
            display::print_header("Circuit Breaker Tripped");
            display::print_field("Config PDA", &config_pda.to_string());
            display::print_field("Reason", &args.reason);
            display::print_field("TVL at Trip", &display::format_sol(args.current_tvl));
            display::print_field("Signature", &sig.to_string());
            println!();
        }
        OutputFormat::Json => {
            let output = serde_json::json!({
                "config": config_pda.to_string(),
                "reason": args.reason,
                "currentTvl": args.current_tvl,
                "signature": sig.to_string(),
            });
            println!("{}", serde_json::to_string_pretty(&output)?);
        }
    }

    Ok(())
}

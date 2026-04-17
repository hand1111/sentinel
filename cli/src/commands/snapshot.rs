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
pub struct SnapshotArgs {
    /// Public key of the protected program
    #[arg(long)]
    pub protected_program: String,

    /// Current TVL in lamports
    #[arg(long)]
    pub current_tvl: u64,
}

pub async fn execute(cfg: &CliConfig, args: SnapshotArgs, output: OutputFormat) -> CliResult<()> {
    let protected_program = Pubkey::from_str(&args.protected_program)
        .map_err(|e| CliError::Config(format!("Invalid protected program key: {}", e)))?;

    let (config_pda, _bump) = Pubkey::find_program_address(
        &[b"sentinel", protected_program.as_ref()],
        &cfg.program_id,
    );

    let rpc = cfg.rpc_client();

    // Build instruction data: discriminator + current_tvl (u64)
    let discriminator: [u8; 8] = [51, 81, 11, 130, 48, 247, 202, 203];
    let mut data = Vec::with_capacity(16);
    data.extend_from_slice(&discriminator);
    data.extend_from_slice(&args.current_tvl.to_le_bytes());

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
            display::print_header("TVL Snapshot Updated");
            display::print_field("Config PDA", &config_pda.to_string());
            display::print_field("TVL", &display::format_sol(args.current_tvl));
            display::print_field("Signature", &sig.to_string());
            println!();
        }
        OutputFormat::Json => {
            let output = serde_json::json!({
                "config": config_pda.to_string(),
                "currentTvl": args.current_tvl,
                "signature": sig.to_string(),
            });
            println!("{}", serde_json::to_string_pretty(&output)?);
        }
    }

    Ok(())
}

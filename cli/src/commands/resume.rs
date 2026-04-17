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
pub struct ResumeArgs {
    /// Public key of the protected program
    #[arg(long)]
    pub protected_program: String,
}

pub async fn execute(cfg: &CliConfig, args: ResumeArgs, output: OutputFormat) -> CliResult<()> {
    let protected_program = Pubkey::from_str(&args.protected_program)
        .map_err(|e| CliError::Config(format!("Invalid protected program key: {}", e)))?;

    let (config_pda, _bump) = Pubkey::find_program_address(
        &[b"sentinel", protected_program.as_ref()],
        &cfg.program_id,
    );

    let rpc = cfg.rpc_client();

    // Build instruction data: discriminator only (no args)
    let discriminator: [u8; 8] = [218, 206, 82, 81, 172, 4, 63, 163];
    let data = discriminator.to_vec();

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
            display::print_header("Circuit Breaker Resumed");
            display::print_field("Config PDA", &config_pda.to_string());
            display::print_field("Authority", &cfg.authority().to_string());
            display::print_field("Signature", &sig.to_string());
            println!();
        }
        OutputFormat::Json => {
            let output = serde_json::json!({
                "config": config_pda.to_string(),
                "authority": cfg.authority().to_string(),
                "signature": sig.to_string(),
            });
            println!("{}", serde_json::to_string_pretty(&output)?);
        }
    }

    Ok(())
}

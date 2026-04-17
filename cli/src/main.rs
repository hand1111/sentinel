mod commands;
mod config;
mod display;
mod error;

use clap::{Parser, Subcommand};
use crate::config::CliConfig;
use crate::error::CliResult;

#[derive(Parser)]
#[command(
    name = "sentinel-cli",
    about = "SENTINEL - DeFi circuit breaker protocol CLI",
    version,
    propagate_version = true
)]
struct Cli {
    /// Solana RPC URL
    #[arg(long, env = "SENTINEL_RPC_URL")]
    rpc_url: Option<String>,

    /// Path to keypair file
    #[arg(long, short = 'k', env = "SENTINEL_KEYPAIR_PATH")]
    keypair: Option<String>,

    /// Output format
    #[arg(long, default_value = "text")]
    output: OutputFormat,

    #[command(subcommand)]
    command: Commands,
}

#[derive(Clone, Copy, clap::ValueEnum)]
enum OutputFormat {
    Text,
    Json,
}

#[derive(Subcommand)]
enum Commands {
    /// Initialize a new SENTINEL config for a protected program
    Initialize(commands::initialize::InitializeArgs),
    /// Fetch and display the current config state
    Status(commands::status::StatusArgs),
    /// Force trip the circuit breaker
    Trip(commands::trip::TripArgs),
    /// Resume a tripped circuit breaker
    Resume(commands::resume::ResumeArgs),
    /// Push a TVL snapshot into the ring buffer
    Snapshot(commands::snapshot::SnapshotArgs),
    /// Update config parameters (rate limit, breaker thresholds)
    Config(commands::config::ConfigArgs),
}

#[tokio::main]
async fn main() -> CliResult<()> {
    let cli = Cli::parse();

    let cfg = CliConfig::load(cli.rpc_url, cli.keypair)?;

    match cli.command {
        Commands::Initialize(args) => {
            commands::initialize::execute(&cfg, args, cli.output).await
        }
        Commands::Status(args) => {
            commands::status::execute(&cfg, args, cli.output).await
        }
        Commands::Trip(args) => {
            commands::trip::execute(&cfg, args, cli.output).await
        }
        Commands::Resume(args) => {
            commands::resume::execute(&cfg, args, cli.output).await
        }
        Commands::Snapshot(args) => {
            commands::snapshot::execute(&cfg, args, cli.output).await
        }
        Commands::Config(args) => {
            commands::config::execute(&cfg, args, cli.output).await
        }
    }
}

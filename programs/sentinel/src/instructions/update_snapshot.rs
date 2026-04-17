use anchor_lang::prelude::*;
use crate::constants::*;
use crate::error::SentinelError;
use crate::state::*;

/// Permissionless snapshot update — any watcher / crank can push the current
/// TVL reading into the ring buffer so the breaker has a baseline to compare.
#[derive(Accounts)]
pub struct UpdateSnapshot<'info> {
    pub cranker: Signer<'info>,

    #[account(
        mut,
        constraint = config.status == STATUS_ACTIVE @ SentinelError::CircuitTripped,
    )]
    pub config: Account<'info, SentinelConfig>,
}

pub fn handle_update_snapshot(ctx: Context<UpdateSnapshot>, current_tvl: u64) -> Result<()> {
    let cfg = &mut ctx.accounts.config;
    let clock = Clock::get()?;

    let head = cfg.snapshot_head as usize % MAX_TVL_SNAPSHOTS;
    cfg.tvl_snapshots[head] = TvlSnapshot {
        slot: clock.slot,
        unix_timestamp: clock.unix_timestamp,
        tvl_lamports: current_tvl,
    };
    cfg.snapshot_head = ((head + 1) % MAX_TVL_SNAPSHOTS) as u8;
    cfg.total_protected_value = current_tvl;

    Ok(())
}

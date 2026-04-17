use anchor_lang::prelude::*;
use crate::constants::*;
use crate::error::SentinelError;
use crate::state::*;

#[derive(Accounts)]
pub struct Resume<'info> {
    pub authority: Signer<'info>,

    #[account(
        mut,
        has_one = authority @ SentinelError::Unauthorized,
        constraint = config.status == STATUS_TRIPPED @ SentinelError::NotTripped,
    )]
    pub config: Account<'info, SentinelConfig>,
}

pub fn handle_resume(ctx: Context<Resume>) -> Result<()> {
    let cfg = &mut ctx.accounts.config;
    cfg.status = STATUS_ACTIVE;

    // Reset snapshots so the breaker starts fresh after resume.
    cfg.tvl_snapshots = [crate::state::TvlSnapshot::default(); MAX_TVL_SNAPSHOTS];
    cfg.snapshot_head = 0;

    emit!(BreakerResumed {
        config: cfg.key(),
        protected_program: cfg.protected_program,
        resumed_by: ctx.accounts.authority.key(),
    });

    Ok(())
}

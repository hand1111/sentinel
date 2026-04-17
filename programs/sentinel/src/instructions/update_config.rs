use anchor_lang::prelude::*;
use crate::error::SentinelError;
use crate::state::*;

#[derive(Accounts)]
pub struct UpdateConfig<'info> {
    pub authority: Signer<'info>,

    #[account(
        mut,
        has_one = authority @ SentinelError::Unauthorized,
    )]
    pub config: Account<'info, SentinelConfig>,
}

pub fn handle_update_config(
    ctx: Context<UpdateConfig>,
    rate_limit: Option<RateLimitParams>,
    breaker: Option<BreakerParams>,
) -> Result<()> {
    let cfg = &mut ctx.accounts.config;
    if let Some(rl) = rate_limit {
        cfg.rate_limit = rl;
    }
    if let Some(br) = breaker {
        cfg.breaker = br;
    }
    Ok(())
}

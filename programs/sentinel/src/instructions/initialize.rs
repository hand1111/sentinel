use anchor_lang::prelude::*;
use crate::constants::*;
use crate::state::*;

#[derive(Accounts)]
#[instruction(protected_program: Pubkey)]
pub struct Initialize<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        init,
        payer = authority,
        space = SentinelConfig::SIZE,
        seeds = [SENTINEL_SEED, protected_program.as_ref()],
        bump,
    )]
    pub config: Account<'info, SentinelConfig>,

    pub system_program: Program<'info, System>,
}

pub fn handle_initialize(
    ctx: Context<Initialize>,
    protected_program: Pubkey,
    rate_limit: Option<RateLimitParams>,
    breaker: Option<BreakerParams>,
) -> Result<()> {
    let cfg = &mut ctx.accounts.config;
    cfg.authority = ctx.accounts.authority.key();
    cfg.protected_program = protected_program;
    cfg.status = STATUS_ACTIVE;

    cfg.rate_limit = rate_limit.unwrap_or(RateLimitParams {
        window_seconds: DEFAULT_WINDOW_SECONDS,
        max_pct_per_wallet_bps: DEFAULT_MAX_PCT_PER_WALLET_BPS,
        max_pct_per_tx_bps: DEFAULT_MAX_PCT_PER_TX_BPS,
    });

    cfg.breaker = breaker.unwrap_or(BreakerParams {
        tvl_drop_bps: DEFAULT_TVL_DROP_BPS,
        tvl_window_seconds: DEFAULT_WINDOW_SECONDS,
        price_deviation_bps: DEFAULT_PRICE_DEVIATION_BPS,
        concurrent_large_withdrawals: DEFAULT_CONCURRENT_LARGE,
    });

    cfg.snapshot_head = 0;
    cfg.trip_count = 0;
    cfg.last_trip_slot = 0;
    cfg.total_protected_value = 0;
    cfg.bump = ctx.bumps.config;

    emit!(BreakerInitialized {
        config: cfg.key(),
        protected_program,
        authority: cfg.authority,
    });

    Ok(())
}

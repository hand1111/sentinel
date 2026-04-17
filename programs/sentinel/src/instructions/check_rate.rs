use anchor_lang::prelude::*;
use crate::constants::*;
use crate::error::SentinelError;
use crate::state::*;

#[derive(Accounts)]
pub struct CheckRate<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,

    #[account(
        constraint = config.status == STATUS_ACTIVE @ SentinelError::CircuitTripped,
    )]
    pub config: Account<'info, SentinelConfig>,

    #[account(
        init_if_needed,
        payer = payer,
        space = UserRateState::SIZE,
        seeds = [RATE_SEED, config.key().as_ref(), payer.key().as_ref()],
        bump,
    )]
    pub user_rate: Account<'info, UserRateState>,

    pub system_program: Program<'info, System>,
}

pub fn handle_check_rate(
    ctx: Context<CheckRate>,
    amount: u64,
    current_tvl: u64,
) -> Result<()> {
    let cfg = &ctx.accounts.config;
    let rate = &mut ctx.accounts.user_rate;
    let now = Clock::get()?.unix_timestamp;

    // ── single-tx cap ──────────────────────────────────────────────────
    let max_per_tx = current_tvl
        .checked_mul(cfg.rate_limit.max_pct_per_tx_bps as u64)
        .unwrap_or(u64::MAX)
        / BPS_SCALE;
    require!(amount <= max_per_tx, SentinelError::TxTooLarge);

    // ── sliding window ─────────────────────────────────────────────────
    let window = cfg.rate_limit.window_seconds as i64;
    if rate.window_start == 0 || now - rate.window_start >= window {
        // new window
        rate.window_start = now;
        rate.withdrawn_in_window = 0;
        rate.wallet = ctx.accounts.payer.key();
        rate.sentinel_config = cfg.key();
    }

    let max_in_window = current_tvl
        .checked_mul(cfg.rate_limit.max_pct_per_wallet_bps as u64)
        .unwrap_or(u64::MAX)
        / BPS_SCALE;

    let after = rate.withdrawn_in_window.saturating_add(amount);
    require!(after <= max_in_window, SentinelError::RateLimited);

    rate.withdrawn_in_window = after;
    if rate.bump == 0 {
        rate.bump = ctx.bumps.user_rate;
    }

    Ok(())
}

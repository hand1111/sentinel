use anchor_lang::prelude::*;
use crate::constants::*;
use crate::error::SentinelError;
use crate::state::*;

#[derive(Accounts)]
pub struct CheckBreaker<'info> {
    #[account(
        mut,
        constraint = config.status == STATUS_ACTIVE @ SentinelError::CircuitTripped,
    )]
    pub config: Account<'info, SentinelConfig>,
}

pub fn handle_check_breaker(
    ctx: Context<CheckBreaker>,
    current_tvl: u64,
) -> Result<()> {
    let cfg = &mut ctx.accounts.config;
    let now = Clock::get()?.unix_timestamp;
    let window = cfg.breaker.tvl_window_seconds as i64;

    // Find the oldest snapshot within the breaker window.
    let mut oldest_tvl: Option<u64> = None;
    for snap in cfg.tvl_snapshots.iter() {
        if snap.tvl_lamports == 0 {
            continue;
        }
        if now - snap.unix_timestamp <= window {
            match oldest_tvl {
                None => oldest_tvl = Some(snap.tvl_lamports),
                Some(prev) => {
                    if snap.tvl_lamports > prev {
                        oldest_tvl = Some(snap.tvl_lamports);
                    }
                }
            }
        }
    }

    // If we have a reference TVL, check the drop.
    if let Some(ref_tvl) = oldest_tvl {
        if ref_tvl > 0 && current_tvl < ref_tvl {
            let drop_bps = ((ref_tvl - current_tvl) as u128)
                .checked_mul(BPS_SCALE as u128)
                .unwrap_or(u128::MAX)
                / (ref_tvl as u128);

            if drop_bps >= cfg.breaker.tvl_drop_bps as u128 {
                cfg.status = STATUS_TRIPPED;
                cfg.trip_count += 1;
                cfg.last_trip_slot = Clock::get()?.slot;

                emit!(BreakerTripped {
                    config: cfg.key(),
                    protected_program: cfg.protected_program,
                    trigger: format!(
                        "TVL drop {}bps (ref={}, now={})",
                        drop_bps, ref_tvl, current_tvl
                    ),
                    tvl_at_trip: current_tvl,
                    slot: cfg.last_trip_slot,
                });

                // Return Ok so the trip state persists on-chain.
                // Solana rolls back ALL state on Err, which would undo the trip.
                // The current tx goes through, but EVERY subsequent call to
                // check_breaker / check_rate will see status=TRIPPED via the
                // account constraint and fail immediately.
                return Ok(());
            }
        }
    }

    // Update the total protected value.
    cfg.total_protected_value = current_tvl;

    Ok(())
}

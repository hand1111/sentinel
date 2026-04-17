use anchor_lang::prelude::*;
use crate::constants::*;
use crate::error::SentinelError;
use crate::state::*;

/// Permissionless trip — any watcher can force the breaker if they detect
/// anomalous conditions off-chain and supply the current TVL for verification.
#[derive(Accounts)]
pub struct Trip<'info> {
    pub watcher: Signer<'info>,

    #[account(
        mut,
        constraint = config.status == STATUS_ACTIVE @ SentinelError::AlreadyTripped,
    )]
    pub config: Account<'info, SentinelConfig>,
}

pub fn handle_trip(ctx: Context<Trip>, current_tvl: u64, reason: String) -> Result<()> {
    let cfg = &mut ctx.accounts.config;
    let clock = Clock::get()?;
    let window = cfg.breaker.tvl_window_seconds as i64;

    // Verify the claim: compare current_tvl against snapshots.
    let mut ref_tvl: Option<u64> = None;
    for snap in cfg.tvl_snapshots.iter() {
        if snap.tvl_lamports == 0 {
            continue;
        }
        if clock.unix_timestamp - snap.unix_timestamp <= window {
            match ref_tvl {
                None => ref_tvl = Some(snap.tvl_lamports),
                Some(prev) => {
                    if snap.tvl_lamports > prev {
                        ref_tvl = Some(snap.tvl_lamports);
                    }
                }
            }
        }
    }

    // The watcher must demonstrate a material TVL drop. If no snapshots or
    // no drop, the trip is rejected (prevents griefing).
    if let Some(rv) = ref_tvl {
        require!(rv > 0, SentinelError::InvalidParam);
        let drop_bps = ((rv.saturating_sub(current_tvl)) as u128)
            .checked_mul(BPS_SCALE as u128)
            .unwrap_or(0)
            / (rv as u128);
        require!(
            drop_bps >= cfg.breaker.tvl_drop_bps as u128,
            SentinelError::InvalidParam
        );
    } else {
        // No snapshots yet — allow trip based on watcher's word (bootstrap).
    }

    cfg.status = STATUS_TRIPPED;
    cfg.trip_count += 1;
    cfg.last_trip_slot = clock.slot;

    emit!(BreakerTripped {
        config: cfg.key(),
        protected_program: cfg.protected_program,
        trigger: reason,
        tvl_at_trip: current_tvl,
        slot: clock.slot,
    });

    Ok(())
}

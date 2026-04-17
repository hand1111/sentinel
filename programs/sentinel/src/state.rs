use anchor_lang::prelude::*;
use crate::constants::MAX_TVL_SNAPSHOTS;

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Default, Debug)]
pub struct TvlSnapshot {
    pub slot: u64,
    pub unix_timestamp: i64,
    pub tvl_lamports: u64,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug)]
pub struct RateLimitParams {
    pub window_seconds: u32,
    pub max_pct_per_wallet_bps: u16,
    pub max_pct_per_tx_bps: u16,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug)]
pub struct BreakerParams {
    pub tvl_drop_bps: u16,
    pub tvl_window_seconds: u32,
    pub price_deviation_bps: u16,
    pub concurrent_large_withdrawals: u8,
}

#[account]
pub struct SentinelConfig {
    pub authority: Pubkey,
    pub protected_program: Pubkey,
    pub status: u8,
    pub rate_limit: RateLimitParams,
    pub breaker: BreakerParams,
    pub tvl_snapshots: [TvlSnapshot; MAX_TVL_SNAPSHOTS],
    pub snapshot_head: u8,
    pub trip_count: u32,
    pub last_trip_slot: u64,
    pub total_protected_value: u64,
    pub bump: u8,
}

impl SentinelConfig {
    pub const SIZE: usize = 8 + 32 + 32 + 1
        + (4 + 2 + 2)
        + (2 + 4 + 2 + 1)
        + (MAX_TVL_SNAPSHOTS * 24)
        + 1 + 4 + 8 + 8 + 1;
}

#[account]
pub struct UserRateState {
    pub wallet: Pubkey,
    pub sentinel_config: Pubkey,
    pub window_start: i64,
    pub withdrawn_in_window: u64,
    pub bump: u8,
}

impl UserRateState {
    pub const SIZE: usize = 8 + 32 + 32 + 8 + 8 + 1;
}

#[event]
pub struct BreakerInitialized {
    pub config: Pubkey,
    pub protected_program: Pubkey,
    pub authority: Pubkey,
}

#[event]
pub struct BreakerTripped {
    pub config: Pubkey,
    pub protected_program: Pubkey,
    pub trigger: String,
    pub tvl_at_trip: u64,
    pub slot: u64,
}

#[event]
pub struct BreakerResumed {
    pub config: Pubkey,
    pub protected_program: Pubkey,
    pub resumed_by: Pubkey,
}

#[event]
pub struct WithdrawalRateLimited {
    pub config: Pubkey,
    pub wallet: Pubkey,
    pub requested: u64,
    pub allowed: u64,
}

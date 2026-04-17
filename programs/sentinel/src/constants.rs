use anchor_lang::prelude::*;

#[constant]
pub const SENTINEL_SEED: &[u8] = b"sentinel";
#[constant]
pub const RATE_SEED: &[u8] = b"rate";

pub const BPS_SCALE: u64 = 10_000;

pub const DEFAULT_WINDOW_SECONDS: u32 = 600;
pub const DEFAULT_MAX_PCT_PER_WALLET_BPS: u16 = 200;
pub const DEFAULT_MAX_PCT_PER_TX_BPS: u16 = 1000;
pub const DEFAULT_TVL_DROP_BPS: u16 = 1500;
pub const DEFAULT_PRICE_DEVIATION_BPS: u16 = 2000;
pub const DEFAULT_CONCURRENT_LARGE: u8 = 3;

pub const MAX_TVL_SNAPSHOTS: usize = 16;

pub const STATUS_ACTIVE: u8 = 0;
pub const STATUS_TRIPPED: u8 = 1;
pub const STATUS_COOLDOWN: u8 = 2;

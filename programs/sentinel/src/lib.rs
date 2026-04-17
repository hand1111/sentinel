pub mod constants;
pub mod error;
pub mod instructions;
pub mod state;

use anchor_lang::prelude::*;

pub use constants::*;
pub use error::*;
pub use instructions::*;
pub use state::*;

declare_id!("7usDJL9mqBuhSJXmtZM2GoFHtWTEqccJJTXYLTxyGtkh");

#[program]
pub mod sentinel {
    use super::*;

    pub fn initialize(
        ctx: Context<Initialize>,
        protected_program: Pubkey,
        rate_limit: Option<RateLimitParams>,
        breaker: Option<BreakerParams>,
    ) -> Result<()> {
        instructions::initialize::handle_initialize(ctx, protected_program, rate_limit, breaker)
    }

    pub fn update_config(
        ctx: Context<UpdateConfig>,
        rate_limit: Option<RateLimitParams>,
        breaker: Option<BreakerParams>,
    ) -> Result<()> {
        instructions::update_config::handle_update_config(ctx, rate_limit, breaker)
    }

    pub fn check_rate(ctx: Context<CheckRate>, amount: u64, current_tvl: u64) -> Result<()> {
        instructions::check_rate::handle_check_rate(ctx, amount, current_tvl)
    }

    pub fn check_breaker(ctx: Context<CheckBreaker>, current_tvl: u64) -> Result<()> {
        instructions::check_breaker::handle_check_breaker(ctx, current_tvl)
    }

    pub fn trip(ctx: Context<Trip>, current_tvl: u64, reason: String) -> Result<()> {
        instructions::trip::handle_trip(ctx, current_tvl, reason)
    }

    pub fn resume(ctx: Context<Resume>) -> Result<()> {
        instructions::resume::handle_resume(ctx)
    }

    pub fn update_snapshot(ctx: Context<UpdateSnapshot>, current_tvl: u64) -> Result<()> {
        instructions::update_snapshot::handle_update_snapshot(ctx, current_tvl)
    }
}

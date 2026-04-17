use anchor_lang::prelude::*;

#[error_code]
pub enum SentinelError {
    #[msg("Withdrawal exceeds per-wallet rate limit for the current window.")]
    RateLimited,
    #[msg("Single transaction exceeds maximum allowed percentage of TVL.")]
    TxTooLarge,
    #[msg("Circuit breaker has been tripped — all withdrawals paused.")]
    CircuitTripped,
    #[msg("Protocol is not in tripped state.")]
    NotTripped,
    #[msg("Protocol is already tripped.")]
    AlreadyTripped,
    #[msg("Protocol is already active.")]
    AlreadyActive,
    #[msg("Only the authority may perform this action.")]
    Unauthorized,
    #[msg("TVL drop exceeds breaker threshold.")]
    TvlDropExceeded,
    #[msg("Invalid parameter value.")]
    InvalidParam,
}

# Architecture

## Account Model

SENTINEL uses three on-chain account types:

### SentinelConfig

Primary configuration and state account. One per protected protocol.
Stores rate limit parameters, breaker thresholds, and a ring buffer
of TVL snapshots. PDA seeds: ["sentinel", protected_program].

### UserRateState

Per-wallet withdrawal tracker. Tracks total withdrawn within the
current sliding window. Created on first withdrawal via init_if_needed.
PDA seeds: ["rate", sentinel_config, user_wallet].

### TvlSnapshot

Inline struct within SentinelConfig. Ring buffer of 16 entries storing
slot number, unix timestamp, and TVL in lamports.

## Data Flow

1. Protocol team calls initialize to create SentinelConfig
2. Watchers call update_snapshot periodically to fill the ring buffer
3. On each withdrawal, the protocol CPIs into check_rate and check_breaker
4. If rate limit exceeded, transaction fails with RateLimited error
5. If TVL drops beyond threshold, check_breaker sets status to Tripped
6. Authority calls resume after investigation

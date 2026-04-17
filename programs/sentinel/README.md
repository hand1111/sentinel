# sentinel (on-chain program)

Anchor program implementing the SENTINEL circuit breaker.

## Instructions

| Instruction | Description |
|-------------|-------------|
| initialize | Create SentinelConfig for a protocol |
| update_config | Modify rate limit or breaker parameters |
| check_rate | CPI: enforce per-wallet rate limits |
| check_breaker | CPI: verify breaker not tripped, detect TVL drops |
| trip | Permissionless: force-trip the breaker |
| resume | Authority: resume after investigation |
| update_snapshot | Permissionless: push TVL reading |

## Accounts

- SentinelConfig: per-protocol configuration and state
- UserRateState: per-wallet withdrawal tracker

## Build

```bash
anchor build
```

## Test

```bash
cargo test --package sentinel
```

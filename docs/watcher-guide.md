# Watcher Guide

## What Watchers Do

Watchers are permissionless bots that monitor protected protocols.
They push TVL snapshots and trip the circuit breaker when anomalies
are detected.

## Running a Watcher

1. Clone the repository
2. Configure .env with your RPC endpoint and keypair
3. Run the watcher script:

```bash
npx ts-node examples/watcher_bot.ts
```

## Incentive Model

- First watcher to detect and trip gets rewarded
- False trips result in stake slashing (future version)
- More watchers = faster detection = better protection

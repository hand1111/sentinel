# Security Considerations

## Design Decisions

### Ok() on Trip

When check_breaker detects an anomalous TVL drop, it sets status to
Tripped but returns Ok() instead of Err(). This is intentional: Solana
rolls back all state changes on error. Returning Err would undo the
trip, defeating its purpose. The current withdrawal goes through, but
all subsequent withdrawals are blocked by the status constraint.

### Rate Limiting vs Hard Blocking

Rate limiting throttles rather than blocks. A legitimate whale can
still withdraw their full position, just slower. This reduces false
positives while ensuring exploits cannot drain funds at full speed.

## Edge Cases

### Multi-wallet drain
Individual wallets may stay under the rate limit, but the circuit
breaker catches aggregate TVL drops across all wallets.

### Flash loan attacks
check_breaker compares current TVL against historical snapshots.
Flash loan manipulation within a single transaction is detectable
because the snapshot was recorded in a previous transaction.

### Oracle manipulation
Price deviation checks use confidence intervals. Wide confidence
bands trigger conservative behavior.

## Limitations

- check_breaker relies on periodic snapshot updates by watchers
- Rate limits are per-wallet, not per-identity (Sybil possible)
- Authority can resume prematurely if compromised

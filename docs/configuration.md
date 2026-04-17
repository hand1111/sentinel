# Configuration

## Rate Limit Parameters

| Parameter | Default | Description |
|-----------|---------|-------------|
| window_seconds | 600 | Sliding window duration (10 min) |
| max_pct_per_wallet_bps | 200 | Max withdrawal per wallet (2%) |
| max_pct_per_tx_bps | 1000 | Max single transaction (10%) |

## Breaker Parameters

| Parameter | Default | Description |
|-----------|---------|-------------|
| tvl_drop_bps | 1500 | TVL drop threshold (15%) |
| tvl_window_seconds | 600 | TVL monitoring window (10 min) |
| price_deviation_bps | 2000 | Oracle deviation threshold (20%) |
| concurrent_large_withdrawals | 3 | Simultaneous large withdrawal count |

## Tuning Profiles

Conservative: Lower thresholds for high-value protocols.
Standard: Default values suitable for most protocols.
Permissive: Higher thresholds for high-volume protocols.

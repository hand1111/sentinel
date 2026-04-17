# sentinel-cli

Command-line interface for the SENTINEL circuit breaker protocol on Solana.

## Build

```bash
git clone https://github.com/hand1111/sentinel.git
cd sentinel
cargo build --release -p sentinel-cli
```

The binary will be at `target/release/sentinel-cli`.

## Configuration

The CLI reads configuration from CLI args, environment variables, or Solana defaults:

| Source          | Flag             | Env Var                | Default                         |
| --------------- | ---------------- | ---------------------- | ------------------------------- |
| RPC URL         | `--rpc-url`      | `SENTINEL_RPC_URL`     | `https://api.devnet.solana.com` |
| Keypair         | `-k, --keypair`  | `SENTINEL_KEYPAIR_PATH`| `~/.config/solana/id.json`      |
| Output format   | `--output`       | -                      | `text`                          |

## Commands

| Command      | Description                                    |
| ------------ | ---------------------------------------------- |
| `initialize` | Initialize a SENTINEL config for a program     |
| `status`     | Fetch and display current config state         |
| `trip`       | Force trip the circuit breaker                 |
| `resume`     | Resume a tripped circuit breaker               |
| `snapshot`   | Push a TVL snapshot into the ring buffer        |
| `config`     | Update rate limit and breaker parameters        |

### initialize

```bash
sentinel-cli initialize \
  --protected-program <PUBKEY> \
  --window-seconds 600 \
  --max-per-wallet-bps 200 \
  --max-per-tx-bps 1000 \
  --tvl-drop-bps 1500 \
  --tvl-window-seconds 600 \
  --price-deviation-bps 2000 \
  --concurrent-large 3
```

### status

```bash
sentinel-cli status --protected-program <PUBKEY>
sentinel-cli status --protected-program <PUBKEY> --output json
```

### trip

```bash
sentinel-cli trip \
  --protected-program <PUBKEY> \
  --current-tvl 50000000000 \
  --reason "Anomalous TVL drop detected"
```

### resume

```bash
sentinel-cli resume --protected-program <PUBKEY>
```

### snapshot

```bash
sentinel-cli snapshot \
  --protected-program <PUBKEY> \
  --current-tvl 50000000000
```

### config

```bash
sentinel-cli config \
  --protected-program <PUBKEY> \
  --window-seconds 300 \
  --tvl-drop-bps 2000

sentinel-cli config \
  --protected-program <PUBKEY> \
  --max-per-wallet-bps 500 \
  --max-per-tx-bps 1500 \
  --concurrent-large 5
```

Only the parameters you specify are updated. Omitted parameters retain their current on-chain values.

## Output Formats

All commands support `--output text` (default) and `--output json` for script-friendly output.

## Program ID

Devnet: `7usDJL9mqBuhSJXmtZM2GoFHtWTEqccJJTXYLTxyGtkh`

## License

MIT

# Integration Guide

## Prerequisites

- Anchor 1.0.0+
- Solana CLI 3.x
- SENTINEL program deployed (devnet: 7usDJL9mqBuhSJXmtZM2GoFHtWTEqccJJTXYLTxyGtkh)

## Step 1: Add Dependency

Add sentinel to your program's Cargo.toml:

```toml
[dependencies]
sentinel = { git = "https://github.com/hand1111/sentinel", features = ["cpi"] }
```

## Step 2: Add CPI Calls

In your withdraw instruction handler:

```rust
sentinel::cpi::check_rate(
    CpiContext::new(sentinel_program.to_account_info(), CheckRate {
        payer: ctx.accounts.user.to_account_info(),
        config: ctx.accounts.sentinel_config.to_account_info(),
        user_rate: ctx.accounts.user_rate.to_account_info(),
        system_program: ctx.accounts.system_program.to_account_info(),
    }),
    withdraw_amount,
    vault.amount,
)?;

sentinel::cpi::check_breaker(
    CpiContext::new(sentinel_program.to_account_info(), CheckBreaker {
        config: ctx.accounts.sentinel_config.to_account_info(),
    }),
    vault.amount,
)?;
```

## Step 3: Initialize Config

Use the CLI or SDK to create a SentinelConfig for your protocol.

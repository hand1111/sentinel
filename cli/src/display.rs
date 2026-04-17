use solana_sdk::pubkey::Pubkey;

/// Format a status byte into a human-readable label.
pub fn format_status(status: u8) -> &'static str {
    match status {
        0 => "ACTIVE",
        1 => "TRIPPED",
        2 => "COOLDOWN",
        _ => "UNKNOWN",
    }
}

/// Format a status byte with color escape codes.
pub fn format_status_colored(status: u8) -> String {
    match status {
        0 => format!("\x1b[32m{}\x1b[0m", "ACTIVE"),     // green
        1 => format!("\x1b[31m{}\x1b[0m", "TRIPPED"),    // red
        2 => format!("\x1b[33m{}\x1b[0m", "COOLDOWN"),   // yellow
        _ => format!("\x1b[90m{}\x1b[0m", "UNKNOWN"),    // gray
    }
}

/// Format a basis points value as a percentage string.
pub fn format_bps(bps: u16) -> String {
    let pct = bps as f64 / 100.0;
    format!("{}bps ({:.2}%)", bps, pct)
}

/// Format lamports as SOL with 4 decimal places.
pub fn format_sol(lamports: u64) -> String {
    let sol = lamports as f64 / 1e9;
    format!("{:.4} SOL", sol)
}

/// Truncate a pubkey for display (first 8 + last 4 chars).
pub fn short_pubkey(pubkey: &Pubkey) -> String {
    let s = pubkey.to_string();
    if s.len() > 12 {
        format!("{}...{}", &s[..8], &s[s.len() - 4..])
    } else {
        s
    }
}

/// Print a labeled key-value line to stdout.
pub fn print_field(label: &str, value: &str) {
    println!("  {:<28} {}", label, value);
}

/// Print a section header.
pub fn print_header(title: &str) {
    println!();
    println!("--- {} ---", title);
}

/// Print a separator line.
pub fn print_separator() {
    println!("{}", "-".repeat(60));
}

/// Format a config summary for text output.
pub fn print_config_summary(
    config_key: &Pubkey,
    authority: &Pubkey,
    protected_program: &Pubkey,
    status: u8,
    trip_count: u32,
    total_protected_value: u64,
    window_seconds: u32,
    max_pct_per_wallet_bps: u16,
    max_pct_per_tx_bps: u16,
    tvl_drop_bps: u16,
    tvl_window_seconds: u32,
    price_deviation_bps: u16,
    concurrent_large: u8,
    snapshot_head: u8,
    last_trip_slot: u64,
) {
    print_header("SENTINEL Config");
    print_field("Config", &config_key.to_string());
    print_field("Authority", &authority.to_string());
    print_field("Protected Program", &protected_program.to_string());
    print_field("Status", &format_status_colored(status));
    print_field("Trip Count", &trip_count.to_string());
    print_field("Last Trip Slot", &last_trip_slot.to_string());
    print_field("Total Protected Value", &format_sol(total_protected_value));
    print_field("Snapshot Head", &snapshot_head.to_string());

    print_header("Rate Limit");
    print_field("Window", &format!("{}s", window_seconds));
    print_field("Max Per Wallet", &format_bps(max_pct_per_wallet_bps));
    print_field("Max Per Tx", &format_bps(max_pct_per_tx_bps));

    print_header("Circuit Breaker");
    print_field("TVL Drop Threshold", &format_bps(tvl_drop_bps));
    print_field("TVL Window", &format!("{}s", tvl_window_seconds));
    print_field("Price Deviation", &format_bps(price_deviation_bps));
    print_field("Concurrent Large WDs", &concurrent_large.to_string());
    println!();
}

use {
    anchor_lang::{
        prelude::Pubkey,
        solana_program::instruction::Instruction,
        AccountDeserialize, InstructionData, ToAccountMetas,
    },
    litesvm::LiteSVM,
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
    sentinel::{
        state::{RateLimitParams, BreakerParams},
        SENTINEL_SEED, RATE_SEED,
        STATUS_ACTIVE, STATUS_TRIPPED,
    },
};

fn setup() -> (LiteSVM, Keypair) {
    let mut svm = LiteSVM::new();
    let payer = Keypair::new();
    svm.airdrop(&payer.pubkey(), 20_000_000_000).unwrap();
    let bytes = include_bytes!("../../../target/deploy/sentinel.so");
    svm.add_program(sentinel::id(), bytes).unwrap();
    (svm, payer)
}

fn config_pda(protected: &Pubkey) -> Pubkey {
    Pubkey::find_program_address(
        &[SENTINEL_SEED, protected.as_ref()],
        &sentinel::id(),
    ).0
}

fn rate_pda(config: &Pubkey, wallet: &Pubkey) -> Pubkey {
    Pubkey::find_program_address(
        &[RATE_SEED, config.as_ref(), wallet.as_ref()],
        &sentinel::id(),
    ).0
}

fn send(
    svm: &mut LiteSVM,
    ix: Instruction,
    signers: &[&Keypair],
) -> Result<litesvm::types::TransactionMetadata, litesvm::types::FailedTransactionMetadata> {
    let bh = svm.latest_blockhash();
    let msg = Message::new_with_blockhash(&[ix], Some(&signers[0].pubkey()), &bh);
    let tx = VersionedTransaction::try_new(VersionedMessage::Legacy(msg), signers).unwrap();
    svm.send_transaction(tx)
}

fn init_sentinel(svm: &mut LiteSVM, authority: &Keypair, protected: &Pubkey) -> Pubkey {
    let cfg = config_pda(protected);
    let ix = Instruction::new_with_bytes(
        sentinel::id(),
        &sentinel::instruction::Initialize {
            protected_program: *protected,
            rate_limit: Some(RateLimitParams {
                window_seconds: 600,
                max_pct_per_wallet_bps: 200,  // 2%
                max_pct_per_tx_bps: 1000,      // 10%
            }),
            breaker: Some(BreakerParams {
                tvl_drop_bps: 1500,             // 15%
                tvl_window_seconds: 600,
                price_deviation_bps: 2000,
                concurrent_large_withdrawals: 3,
            }),
        }.data(),
        sentinel::accounts::Initialize {
            authority: authority.pubkey(),
            config: cfg,
            system_program: anchor_lang::system_program::ID,
        }.to_account_metas(None),
    );
    send(svm, ix, &[authority]).expect("init sentinel");
    cfg
}

fn push_snapshot(svm: &mut LiteSVM, cranker: &Keypair, cfg: &Pubkey, tvl: u64) {
    let ix = Instruction::new_with_bytes(
        sentinel::id(),
        &sentinel::instruction::UpdateSnapshot { current_tvl: tvl }.data(),
        sentinel::accounts::UpdateSnapshot {
            cranker: cranker.pubkey(),
            config: *cfg,
        }.to_account_metas(None),
    );
    send(svm, ix, &[cranker]).expect("update snapshot");
}

// ── Tests ────────────────────────────────────────────────────────────────────

#[test]
fn initialize_and_read_config() {
    let (mut svm, payer) = setup();
    let protected = Pubkey::new_unique();
    let cfg = init_sentinel(&mut svm, &payer, &protected);

    let acc = svm.get_account(&cfg).unwrap();
    let config = sentinel::state::SentinelConfig::try_deserialize(
        &mut acc.data.as_slice(),
    ).unwrap();
    assert_eq!(config.status, STATUS_ACTIVE);
    assert_eq!(config.protected_program, protected);
    assert_eq!(config.rate_limit.max_pct_per_wallet_bps, 200);
    assert_eq!(config.breaker.tvl_drop_bps, 1500);
}

#[test]
fn check_rate_passes_within_limit() {
    let (mut svm, payer) = setup();
    let protected = Pubkey::new_unique();
    let cfg = init_sentinel(&mut svm, &payer, &protected);
    let rate = rate_pda(&cfg, &payer.pubkey());

    // TVL = 1_000_000, amount = 10_000 (1%) → under 2% limit → pass
    let ix = Instruction::new_with_bytes(
        sentinel::id(),
        &sentinel::instruction::CheckRate {
            amount: 10_000,
            current_tvl: 1_000_000,
        }.data(),
        sentinel::accounts::CheckRate {
            payer: payer.pubkey(),
            config: cfg,
            user_rate: rate,
            system_program: anchor_lang::system_program::ID,
        }.to_account_metas(None),
    );
    send(&mut svm, ix, &[&payer]).expect("should pass");
}

#[test]
fn check_rate_blocks_over_limit() {
    let (mut svm, payer) = setup();
    let protected = Pubkey::new_unique();
    let cfg = init_sentinel(&mut svm, &payer, &protected);
    let rate = rate_pda(&cfg, &payer.pubkey());

    // TVL = 1_000_000, amount = 30_000 (3%) → over 2% limit → fail
    let ix = Instruction::new_with_bytes(
        sentinel::id(),
        &sentinel::instruction::CheckRate {
            amount: 30_000,
            current_tvl: 1_000_000,
        }.data(),
        sentinel::accounts::CheckRate {
            payer: payer.pubkey(),
            config: cfg,
            user_rate: rate,
            system_program: anchor_lang::system_program::ID,
        }.to_account_metas(None),
    );
    let res = send(&mut svm, ix, &[&payer]);
    assert!(res.is_err(), "should block withdrawal over rate limit");
}

#[test]
fn check_rate_blocks_large_single_tx() {
    let (mut svm, payer) = setup();
    let protected = Pubkey::new_unique();
    let cfg = init_sentinel(&mut svm, &payer, &protected);
    let rate = rate_pda(&cfg, &payer.pubkey());

    // TVL = 1_000_000, amount = 150_000 (15%) → over 10% single-tx limit
    let ix = Instruction::new_with_bytes(
        sentinel::id(),
        &sentinel::instruction::CheckRate {
            amount: 150_000,
            current_tvl: 1_000_000,
        }.data(),
        sentinel::accounts::CheckRate {
            payer: payer.pubkey(),
            config: cfg,
            user_rate: rate,
            system_program: anchor_lang::system_program::ID,
        }.to_account_metas(None),
    );
    let res = send(&mut svm, ix, &[&payer]);
    assert!(res.is_err(), "should block oversized single tx");
}

#[test]
fn breaker_trips_on_tvl_drop() {
    let (mut svm, payer) = setup();
    let protected = Pubkey::new_unique();
    let cfg = init_sentinel(&mut svm, &payer, &protected);

    push_snapshot(&mut svm, &payer, &cfg, 1_000_000);

    // First check_breaker with 20% drop → returns Ok but RECORDS the trip.
    // (Solana rolls back state on Err, so the trip must persist via Ok.)
    let ix = Instruction::new_with_bytes(
        sentinel::id(),
        &sentinel::instruction::CheckBreaker { current_tvl: 800_000 }.data(),
        sentinel::accounts::CheckBreaker { config: cfg }.to_account_metas(None),
    );
    send(&mut svm, ix, &[&payer]).expect("first call succeeds but trips breaker");

    // Verify status flipped to TRIPPED
    let acc = svm.get_account(&cfg).unwrap();
    let config = sentinel::state::SentinelConfig::try_deserialize(
        &mut acc.data.as_slice(),
    ).unwrap();
    assert_eq!(config.status, STATUS_TRIPPED);
    assert_eq!(config.trip_count, 1);

    // Second call → constraint (status == ACTIVE) fails → Err
    let ix2 = Instruction::new_with_bytes(
        sentinel::id(),
        &sentinel::instruction::CheckBreaker { current_tvl: 800_000 }.data(),
        sentinel::accounts::CheckBreaker { config: cfg }.to_account_metas(None),
    );
    assert!(send(&mut svm, ix2, &[&payer]).is_err(), "subsequent calls should fail");
}

#[test]
fn breaker_does_not_trip_on_small_drop() {
    let (mut svm, payer) = setup();
    let protected = Pubkey::new_unique();
    let cfg = init_sentinel(&mut svm, &payer, &protected);

    push_snapshot(&mut svm, &payer, &cfg, 1_000_000);

    // 5% drop → under 15% threshold → should pass
    let ix = Instruction::new_with_bytes(
        sentinel::id(),
        &sentinel::instruction::CheckBreaker {
            current_tvl: 950_000,
        }.data(),
        sentinel::accounts::CheckBreaker { config: cfg }.to_account_metas(None),
    );
    send(&mut svm, ix, &[&payer]).expect("should pass — small drop");
}

#[test]
fn resume_after_trip() {
    let (mut svm, payer) = setup();
    let protected = Pubkey::new_unique();
    let cfg = init_sentinel(&mut svm, &payer, &protected);

    push_snapshot(&mut svm, &payer, &cfg, 1_000_000);

    // Trip via check_breaker (returns Ok, records trip)
    let trip_ix = Instruction::new_with_bytes(
        sentinel::id(),
        &sentinel::instruction::CheckBreaker { current_tvl: 800_000 }.data(),
        sentinel::accounts::CheckBreaker { config: cfg }.to_account_metas(None),
    );
    send(&mut svm, trip_ix, &[&payer]).expect("trip records");

    // Confirm tripped
    let acc = svm.get_account(&cfg).unwrap();
    let c = sentinel::state::SentinelConfig::try_deserialize(&mut acc.data.as_slice()).unwrap();
    assert_eq!(c.status, STATUS_TRIPPED);

    // Resume
    let resume_ix = Instruction::new_with_bytes(
        sentinel::id(),
        &sentinel::instruction::Resume {}.data(),
        sentinel::accounts::Resume {
            authority: payer.pubkey(),
            config: cfg,
        }.to_account_metas(None),
    );
    send(&mut svm, resume_ix, &[&payer]).expect("should resume");

    let acc2 = svm.get_account(&cfg).unwrap();
    let c2 = sentinel::state::SentinelConfig::try_deserialize(&mut acc2.data.as_slice()).unwrap();
    assert_eq!(c2.status, STATUS_ACTIVE);
}

#[test]
fn withdrawal_blocked_when_tripped() {
    let (mut svm, payer) = setup();
    let protected = Pubkey::new_unique();
    let cfg = init_sentinel(&mut svm, &payer, &protected);
    let rate = rate_pda(&cfg, &payer.pubkey());

    push_snapshot(&mut svm, &payer, &cfg, 1_000_000);

    // Trip via check_breaker (Ok, persists)
    send(&mut svm, Instruction::new_with_bytes(
        sentinel::id(),
        &sentinel::instruction::CheckBreaker { current_tvl: 800_000 }.data(),
        sentinel::accounts::CheckBreaker { config: cfg }.to_account_metas(None),
    ), &[&payer]).expect("trip records");

    // Try check_rate while tripped → constraint fails
    let ix = Instruction::new_with_bytes(
        sentinel::id(),
        &sentinel::instruction::CheckRate {
            amount: 100,
            current_tvl: 800_000,
        }.data(),
        sentinel::accounts::CheckRate {
            payer: payer.pubkey(),
            config: cfg,
            user_rate: rate,
            system_program: anchor_lang::system_program::ID,
        }.to_account_metas(None),
    );
    assert!(send(&mut svm, ix, &[&payer]).is_err(), "should block when tripped");
}

import DocsContent from "@/components/docs/DocsContent";
import CodeBlock from "@/components/docs/CodeBlock";

export default function IntegrationPage() {
  return (
    <>
      <DocsContent
        breadcrumbs={[
          { label: "Docs", href: "/docs" },
          { label: "Integration" },
        ]}
      >
        <h1>Integration Guide</h1>
        <p className="docs-lead">
          Add SENTINEL protection to your Solana DeFi protocol in three steps.
          This guide walks through the complete integration from dependency
          setup to production deployment.
        </p>

        <h2 id="step-1">Step 1: Add the Dependency</h2>
        <p>
          Add SENTINEL to your Anchor program&apos;s <code>Cargo.toml</code> with
          the <code>cpi</code> feature flag enabled:
        </p>

        <h2 id="step-2">Step 2: Initialize Your Config</h2>
        <p>
          Before your protocol can use SENTINEL, you need to create a{" "}
          <code>SentinelConfig</code> account. This is typically done once
          during protocol deployment or via an admin instruction.
        </p>
        <p>
          The config PDA is derived from your protocol&apos;s program ID, so each
          program gets exactly one SENTINEL config.
        </p>

        <h2 id="step-3">Step 3: Add CPI Checks to Withdrawals</h2>
        <p>
          This is the core integration point. Add two CPI calls to your
          withdraw instruction:
        </p>
        <ol>
          <li>
            <strong><code>check_rate</code></strong> — Enforces per-wallet withdrawal caps.
            Pass the withdrawal amount and current vault balance.
          </li>
          <li>
            <strong><code>check_breaker</code></strong> — Verifies the circuit breaker
            isn&apos;t tripped. Pass the current vault balance.
          </li>
        </ol>
        <p>
          Both calls should happen <strong>before</strong> you transfer tokens.
          If either fails, the entire transaction reverts — no funds leave the
          vault.
        </p>

        <h2 id="additional-accounts">Additional Accounts</h2>
        <p>
          Your withdraw instruction will need these additional accounts:
        </p>
        <table className="docs-table">
          <thead><tr><th>Account</th><th>Description</th></tr></thead>
          <tbody>
            <tr><td><code>sentinel_program</code></td><td>SENTINEL program ID</td></tr>
            <tr><td><code>sentinel_config</code></td><td>Your protocol&apos;s SentinelConfig PDA</td></tr>
            <tr><td><code>user_rate</code></td><td>UserRateState PDA for the withdrawing user</td></tr>
            <tr><td><code>system_program</code></td><td>Required for UserRateState initialization</td></tr>
          </tbody>
        </table>

        <h2 id="client-side">Client-Side Changes</h2>
        <p>
          Your frontend or SDK needs to derive and pass the SENTINEL PDAs when
          building withdraw transactions:
        </p>

        <h2 id="testing">Testing</h2>
        <p>
          Use litesvm to test SENTINEL integration locally. The test should
          verify:
        </p>
        <ul>
          <li>Normal withdrawals below the rate limit succeed</li>
          <li>Withdrawals exceeding the rate limit fail with <code>RateLimitExceeded</code></li>
          <li>Withdrawals when the breaker is tripped fail with <code>BreakerTripped</code></li>
          <li>Rate limits reset after the window expires</li>
          <li>The breaker can be tripped and resumed correctly</li>
        </ul>

        <div className="docs-callout">
          <strong>Production Checklist</strong>
          <ul>
            <li>Set rate limit window to at least 3600 seconds (1 hour)</li>
            <li>Set max withdrawal to a reasonable percentage of TVL (500-1000 bps)</li>
            <li>Set breaker drop threshold to 1500 bps (15%)</li>
            <li>Ensure at least 2-3 independent watchers are running</li>
            <li>Test trip and resume flow on devnet before mainnet</li>
          </ul>
        </div>
      </DocsContent>

      <aside className="docs-code-panel">
        <div className="docs-code-panel-inner">
          <CodeBlock filename="Cargo.toml" language="toml">{`[dependencies]
sentinel = { version = "0.1.0", features = ["cpi"] }
anchor-lang = "0.31"
anchor-spl = "0.31"`}</CodeBlock>

          <CodeBlock filename="initialize_sentinel.rs" language="rust">{`pub fn initialize_sentinel(
    ctx: Context<InitSentinel>,
) -> Result<()> {
    sentinel::cpi::initialize(
        CpiContext::new(
            ctx.accounts.sentinel_program.to_account_info(),
            sentinel::cpi::accounts::Initialize {
                authority: ctx.accounts.authority.to_account_info(),
                config: ctx.accounts.sentinel_config.to_account_info(),
                protected_program: ctx.accounts.program_id.to_account_info(),
                system_program: ctx.accounts.system_program.to_account_info(),
            },
        ),
        RateLimitParams {
            window_seconds: 3600,
            max_amount: 100_000_000_000, // 100 SOL
            max_pct_bps: 500,            // 5% of TVL
        },
        BreakerParams {
            drop_threshold_bps: 1500,    // 15% drop
            min_snapshots: 3,
            cooldown_slots: 100,
        },
    )?;
    Ok(())
}`}</CodeBlock>

          <CodeBlock filename="withdraw.rs" language="rust">{`pub fn withdraw(
    ctx: Context<Withdraw>,
    amount: u64,
) -> Result<()> {
    let vault = &ctx.accounts.vault;

    // SENTINEL rate limit check
    sentinel::cpi::check_rate(
        CpiContext::new(
            ctx.accounts.sentinel_program.to_account_info(),
            CheckRate {
                payer: ctx.accounts.user.to_account_info(),
                config: ctx.accounts.sentinel_config.to_account_info(),
                user_rate: ctx.accounts.user_rate.to_account_info(),
                system_program: ctx.accounts.system_program.to_account_info(),
            },
        ),
        amount,
        vault.amount,
    )?;

    // SENTINEL breaker check
    sentinel::cpi::check_breaker(
        CpiContext::new(
            ctx.accounts.sentinel_program.to_account_info(),
            CheckBreaker {
                config: ctx.accounts.sentinel_config.to_account_info(),
            },
        ),
        vault.amount,
    )?;

    // --- proceed with token transfer ---
    token::transfer(
        CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            Transfer {
                from: vault.to_account_info(),
                to: ctx.accounts.user_token.to_account_info(),
                authority: ctx.accounts.vault_authority.to_account_info(),
            },
            &[&vault_seeds],
        ),
        amount,
    )?;

    Ok(())
}`}</CodeBlock>

          <CodeBlock filename="client.ts" language="typescript">{`import { PublicKey } from "@solana/web3.js";

const SENTINEL_PROGRAM_ID = new PublicKey(
  "7usDJL9mqBuhSJXmtZM2GoFHtWTEqccJJTXYLTxyGtkh"
);

// Derive config PDA
const [configPda] = PublicKey.findProgramAddressSync(
  [Buffer.from("sentinel"), yourProgramId.toBuffer()],
  SENTINEL_PROGRAM_ID
);

// Derive user rate PDA
const [userRatePda] = PublicKey.findProgramAddressSync(
  [
    Buffer.from("rate"),
    configPda.toBuffer(),
    userWallet.toBuffer(),
  ],
  SENTINEL_PROGRAM_ID
);

// Add to your withdraw instruction
const tx = await program.methods
  .withdraw(new anchor.BN(amount))
  .accounts({
    user: wallet.publicKey,
    vault: vaultPda,
    sentinelProgram: SENTINEL_PROGRAM_ID,
    sentinelConfig: configPda,
    userRate: userRatePda,
    systemProgram: SystemProgram.programId,
  })
  .rpc();`}</CodeBlock>
        </div>
      </aside>
    </>
  );
}

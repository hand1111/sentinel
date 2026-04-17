/** SENTINEL program error codes mapped from the on-chain enum. */
export enum SentinelError {
  /** Withdrawal exceeds per-wallet rate limit for the current window. */
  RateLimited = 6000,
  /** Single transaction exceeds maximum allowed percentage of TVL. */
  TxTooLarge = 6001,
  /** Circuit breaker has been tripped -- all withdrawals paused. */
  CircuitTripped = 6002,
  /** Protocol is not in tripped state. */
  NotTripped = 6003,
  /** Protocol is already tripped. */
  AlreadyTripped = 6004,
  /** Protocol is already active. */
  AlreadyActive = 6005,
  /** Only the authority may perform this action. */
  Unauthorized = 6006,
  /** TVL drop exceeds breaker threshold. */
  TvlDropExceeded = 6007,
  /** Invalid parameter value. */
  InvalidParam = 6008,
}

/** Human-readable error messages keyed by error code. */
export const SENTINEL_ERROR_MESSAGES: Record<number, string> = {
  [SentinelError.RateLimited]:
    "Withdrawal exceeds per-wallet rate limit for the current window.",
  [SentinelError.TxTooLarge]:
    "Single transaction exceeds maximum allowed percentage of TVL.",
  [SentinelError.CircuitTripped]:
    "Circuit breaker has been tripped -- all withdrawals paused.",
  [SentinelError.NotTripped]: "Protocol is not in tripped state.",
  [SentinelError.AlreadyTripped]: "Protocol is already tripped.",
  [SentinelError.AlreadyActive]: "Protocol is already active.",
  [SentinelError.Unauthorized]:
    "Only the authority may perform this action.",
  [SentinelError.TvlDropExceeded]:
    "TVL drop exceeds breaker threshold.",
  [SentinelError.InvalidParam]: "Invalid parameter value.",
};

/**
 * Parse an Anchor transaction error to extract SENTINEL-specific error info.
 * Returns the error code and message if recognized, null otherwise.
 */
export function parseSentinelError(
  err: unknown
): { code: SentinelError; message: string } | null {
  if (!err || typeof err !== "object") return null;

  const errObj = err as Record<string, unknown>;
  let code: number | undefined;

  // Anchor format: { error: { errorCode: { number: 6000 } } }
  if (
    errObj.error &&
    typeof errObj.error === "object" &&
    (errObj.error as Record<string, unknown>).errorCode
  ) {
    const errorCode = (errObj.error as Record<string, unknown>)
      .errorCode as Record<string, unknown>;
    code = errorCode.number as number;
  }

  // Simple format: { code: 6000 }
  if (code === undefined && typeof errObj.code === "number") {
    code = errObj.code;
  }

  // Log-based extraction: "custom program error: 0x..."
  if (code === undefined && errObj.logs && Array.isArray(errObj.logs)) {
    for (const log of errObj.logs) {
      if (typeof log === "string") {
        const match = log.match(/custom program error: 0x([0-9a-fA-F]+)/);
        if (match) {
          code = parseInt(match[1], 16);
          break;
        }
      }
    }
  }

  if (code !== undefined && code in SENTINEL_ERROR_MESSAGES) {
    return {
      code: code as SentinelError,
      message: SENTINEL_ERROR_MESSAGES[code],
    };
  }

  return null;
}

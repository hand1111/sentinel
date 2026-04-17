# Changelog

All notable changes to SENTINEL are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/).

## [0.4.1] - 2026-04-17

### Fixed
- Snapshot skip condition uses tvl_lamports instead of unix_timestamp
- Circuit breaker returns Ok on trip to persist state

### Changed
- Updated test suite to verify trip persistence behavior

## [0.4.0] - 2026-04-15

### Added
- Watcher network update_snapshot instruction
- Permissionless trip with TVL verification
- TypeScript SDK with full instruction coverage
- CLI tool for protocol management

## [0.3.0] - 2026-04-08

### Added
- check_breaker instruction with ring buffer TVL snapshots
- Oracle price deviation threshold
- Resume instruction with snapshot reset

## [0.2.0] - 2026-03-28

### Added
- check_rate instruction with sliding window rate limiting
- UserRateState PDA per wallet
- init_if_needed for automatic rate state creation

## [0.1.0] - 2026-03-15

### Added
- Initial program scaffold
- SentinelConfig account structure
- initialize and update_config instructions

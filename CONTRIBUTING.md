# Contributing to SENTINEL

## Getting Started

1. Fork the repository
2. Clone your fork
3. Create a feature branch from main
4. Make your changes
5. Run tests and formatting checks
6. Submit a pull request

## Code Style

- Rust: follow rustfmt.toml, run `cargo fmt` before committing
- TypeScript: follow prettier, run `npm run format` in sdk/

## Testing

- Program tests: `cargo test --package sentinel`
- SDK tests: `cd sdk && npm test`

## Pull Requests

- Use conventional commits (feat:, fix:, refactor:, docs:)
- Keep PRs focused on a single change
- Include tests for new functionality
- Update documentation as needed

## Code of Conduct

This project follows the [Contributor Covenant](CODE_OF_CONDUCT.md).

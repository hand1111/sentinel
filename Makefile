MAKEFLAGS += --no-print-directory

.PHONY: build test lint format clean check sdk-build sdk-test

build:
	cargo build --workspace

test:
	cargo test --package sentinel

lint:
	cargo clippy --workspace -- -W warnings

format:
	cargo fmt --all

clean:
	cargo clean
	rm -rf sdk/dist

check:
	cargo check --workspace

sdk-build:
	cd sdk && npm run build

sdk-test:
	cd sdk && npm test

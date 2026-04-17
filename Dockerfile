FROM rust:1.84-slim-bookworm AS builder
RUN apt-get update && apt-get install -y pkg-config libssl-dev build-essential \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY Cargo.toml Cargo.lock* rust-toolchain.toml ./
COPY programs/sentinel/Cargo.toml programs/sentinel/
COPY cli/Cargo.toml cli/
RUN mkdir -p programs/sentinel/src cli/src && \
    echo "fn main() {}" > cli/src/main.rs && \
    touch programs/sentinel/src/lib.rs && \
    cargo build --release -p sentinel-cli 2>/dev/null || true
COPY programs programs
COPY cli cli
RUN cargo build --release -p sentinel-cli

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y ca-certificates libssl3 \
    && rm -rf /var/lib/apt/lists/*
RUN useradd -r -u 1001 -m sentinel
COPY --from=builder /app/target/release/sentinel-cli /usr/local/bin/sentinel-cli
USER sentinel
ENTRYPOINT ["sentinel-cli"]

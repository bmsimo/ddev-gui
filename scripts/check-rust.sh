#!/usr/bin/env bash
set -euo pipefail

repo_root="$(git rev-parse --show-toplevel)"
lockfile="$repo_root/src-tauri/Cargo.lock"
audit_advisory_db="${CARGO_HOME:-$HOME/.cargo}/advisory-db"

if ! cargo clippy --version >/dev/null 2>&1; then
  echo "check-rust: cargo clippy is required but was not found." >&2
  echo "Install it with: rustup component add clippy" >&2
  exit 1
fi

if ! command -v cargo-audit >/dev/null 2>&1; then
  echo "check-rust: cargo-audit is required but was not found on PATH." >&2
  echo "Install it with: cargo install cargo-audit" >&2
  exit 1
fi

if ! command -v cargo-vet >/dev/null 2>&1; then
  echo "check-rust: cargo-vet is required but was not found on PATH." >&2
  echo "Install it with: cargo install cargo-vet" >&2
  exit 1
fi

if [[ ! -f "$lockfile" ]]; then
  echo "check-rust: expected Rust lockfile at $lockfile" >&2
  exit 1
fi

echo "check-rust: running cargo clippy"
(
  cd "$repo_root/src-tauri"
  cargo clippy --all-targets --all-features -- -D warnings
)

if [[ -d "$audit_advisory_db" ]]; then
  echo "check-rust: running cargo audit against src-tauri/Cargo.lock using cached advisory DB"
  cargo audit --file "$lockfile" --no-fetch --stale
else
  echo "check-rust: running cargo audit against src-tauri/Cargo.lock"
  cargo audit --file "$lockfile"
fi

echo "check-rust: running cargo vet"
(
  cd "$repo_root/src-tauri"
  cargo vet
)

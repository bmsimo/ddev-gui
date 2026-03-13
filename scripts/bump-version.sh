#!/usr/bin/env bash
# bump-version.sh [patch|minor|major]
# Updates the version in package.json, src-tauri/tauri.conf.json,
# src-tauri/Cargo.toml ([package] section only), and src-tauri/Cargo.lock.
set -euo pipefail

BUMP="${1:-patch}"
repo_root="$(git rev-parse --show-toplevel)"
cd "$repo_root"

case "$BUMP" in
  major|minor|patch) ;;
  *) printf 'Usage: %s [patch|minor|major]\n' "$(basename "$0")" >&2; exit 2 ;;
esac

# Read current version from package.json (single source of truth)
current_version="$(node -pe "require('./package.json').version")"
IFS='.' read -r maj min pat <<< "$current_version"

case "$BUMP" in
  major) maj=$((maj + 1)); min=0; pat=0 ;;
  minor) min=$((min + 1)); pat=0 ;;
  patch) pat=$((pat + 1)) ;;
esac

new_version="${maj}.${min}.${pat}"
printf 'Bumping version: %s → %s\n' "$current_version" "$new_version"

# 1. package.json
node -e "
const fs = require('fs');
const p = JSON.parse(fs.readFileSync('package.json', 'utf8'));
p.version = '${new_version}';
fs.writeFileSync('package.json', JSON.stringify(p, null, 2) + '\n');
"

# 2. src-tauri/tauri.conf.json
node -e "
const fs = require('fs');
const p = JSON.parse(fs.readFileSync('src-tauri/tauri.conf.json', 'utf8'));
p.version = '${new_version}';
fs.writeFileSync('src-tauri/tauri.conf.json', JSON.stringify(p, null, 2) + '\n');
"

# 3. src-tauri/Cargo.toml — update version only within the [package] section
awk -v new_ver="$new_version" '
  /^\[package\]$/     { in_pkg=1 }
  /^\[/ && !/^\[package\]$/ { in_pkg=0 }
  in_pkg && /^version[ \t]*=[ \t]*"/ && !patched {
    sub(/"[^"]*"/, "\"" new_ver "\""); patched=1
  }
  { print }
' src-tauri/Cargo.toml > src-tauri/Cargo.toml.tmp
mv src-tauri/Cargo.toml.tmp src-tauri/Cargo.toml

# 4. src-tauri/Cargo.lock — update the [[package]] entry for this crate
awk -v new_ver="$new_version" '
  /^\[\[package\]\]$/           { in_block=1; saw_name=0 }
  in_block && /^name = "ddev-gui"$/ { saw_name=1 }
  saw_name && /^version = "/    { sub(/"[^"]*"/, "\"" new_ver "\""); saw_name=0; in_block=0 }
  { print }
' src-tauri/Cargo.lock > src-tauri/Cargo.lock.tmp
mv src-tauri/Cargo.lock.tmp src-tauri/Cargo.lock

printf 'Done. Version is now %s\n' "$new_version"

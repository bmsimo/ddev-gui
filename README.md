# DDEV GUI

![DDEV GUI](./screenshot.png)

Desktop app for managing [DDEV](https://ddev.com/) projects without living in the terminal.

DDEV GUI is a Tauri v2 application with a React/TypeScript frontend and a Rust backend that wraps the `ddev` CLI. It gives you a native interface for day-to-day local environment work: starting and stopping projects, checking service health, streaming logs, managing databases and snapshots, and running project-specific tooling from one place.

## What It Does

- View all local DDEV projects in a searchable dashboard with status filters.
- Start, stop, restart, and batch-operate on multiple projects.
- Inspect project details, services, URLs, addons, config, and database info.
- Stream logs in real time with per-service filtering.
- Import and export databases, and create, restore, or delete snapshots.
- Run project tools such as `drush`, `wp`, and `artisan`, plus generic `ddev exec` commands.
- Discover and run custom host commands from `.ddev/commands/host`.
- Toggle Xdebug, launch Mailpit or database clients, and open project URLs.
- Run provider sync workflows (`ddev pull` / `ddev push`) and `ddev share`.
- Create new DDEV project configs from a guided wizard.
- Switch between role-based UI modes for designers, frontend developers, and backend developers.
- Receive OS notifications for lifecycle actions and use the desktop tray integration.

## Why This Exists

The app is especially useful when you:

- manage several local projects at once
- want a friendlier interface for teammates who do not live in the terminal
- need quick access to logs, snapshots, provider sync, or project health
- want a safer UI boundary where the frontend never shells out directly

## Architecture

All DDEV commands run in Rust. The frontend communicates with the backend through Tauri IPC, and the backend executes `ddev` with typed command handlers.

```text
React UI (invoke)
  -> Rust Tauri commands
    -> ddev CLI
  <- typed results / streaming channels
```

That split is intentional:

- the frontend never executes shell commands directly
- command execution is centralized in `src-tauri/src/ddev/executor.rs`
- long-running workflows such as logs, sharing, and provider sync stream output back over Tauri channels

## Feature Overview

### Dashboard

- Project cards with status, type, primary actions, and quick navigation
- Search and status filtering
- Multi-select with batch start, stop, and restart
- System health overview for Docker, router state, and disk usage

### Project Workspace

- Overview, services, URLs, database, tools, addons, and config tabs
- Role-based visibility so advanced tooling is only shown when appropriate
- Built-in database client launchers and project health checks
- Config file editing through the desktop app

### Logs and Databases

- Real-time log streaming with service-specific filtering
- Database import and export
- Snapshot lifecycle management: create, restore, and delete

### Developer Tooling

- Built-in support for `ddev drush`, `ddev wp`, and `ddev artisan`
- Generic `ddev exec` support with optional service targeting
- Custom command discovery from `.ddev/commands/host`
- Xdebug toggle, provider sync, and `ddev share` support

## Requirements

Before running the app locally, make sure you have:

- [DDEV](https://ddev.com/get-started/) installed and available on your `PATH`
- a working Docker runtime supported by DDEV
- a current LTS version of Node.js and `npm`
- the Rust stable toolchain
- the native system dependencies required by [Tauri](https://tauri.app/start/prerequisites/)

If `ddev version` does not work in your terminal, the app will not be able to manage projects either.

## Quick Start

```bash
git clone <your-repo-url>
cd ddev-gui
npm install
npm run tauri dev
```

The app will start the React dev server and the Tauri desktop shell together.

## Development Commands

| Command                                            | Purpose                                                      |
| -------------------------------------------------- | ------------------------------------------------------------ |
| `npm run tauri dev`                                | Run the full desktop app in development mode                 |
| `npm run tauri build`                              | Build production desktop bundles                             |
| `npx tsc --noEmit`                                 | Run TypeScript type checks                                   |
| `cargo build --manifest-path src-tauri/Cargo.toml` | Build the Rust backend only                                  |
| `bash ./scripts/check-rust.sh`                     | Run the Rust workspace gate used by the pre-push hook        |
| `cd src-tauri && cargo clippy --all-targets --all-features -- -D warnings` | Run strict Rust linting |
| `cargo audit --file src-tauri/Cargo.lock`          | Audit Rust dependencies for known vulnerabilities |
| `cd src-tauri && cargo vet`                        | Verify Rust dependencies against the workspace vet policy |
| `gitleaks protect --staged --source . --no-banner` | Scan staged changes for secrets before committing            |
| `semgrep scan --config p/default --error --metrics=off <staged-files>` | Run Semgrep checks against staged files     |
| `npm run docs:check`                               | Check whether documentation is aligned with the current diff |
| `npm run docs:check:staged`                        | Check documentation against staged changes                   |
| `npm run docs:update`                              | Ask Codex to update impacted docs from the staged diff       |
| `npm run hooks:install`                            | Install the repo git hooks                                   |
| `npm run version:patch`                            | Bump the patch version across app manifests                  |
| `npm run version:minor`                            | Bump the minor version across app manifests                  |
| `npm run version:major`                            | Bump the major version across app manifests                  |

## Build and Packaging

```bash
npm run tauri build
```

Tauri will generate native bundles for the current platform. Build output is written under `src-tauri/target/release/bundle/`.

On macOS, the configured production build creates the native app bundle and disk image artifacts. Tauri also supports native packaging for Windows and Linux from their respective build environments.

## Project Structure

```text
.
├── src/                 # React frontend
├── src-tauri/           # Rust backend and Tauri configuration
├── scripts/             # Docs/versioning/git-hook helpers
├── AGENTS.md            # Repo-specific implementation guidance
├── TODO.md              # Roadmap and feature status
└── PLAN.md              # Historical implementation plan
```

## Contributing

Contributions are easier to review when they keep code and repo docs in sync.

1. Install dependencies and git hooks with `npm install` and `npm run hooks:install`.
2. Install local commit/push tooling if needed: `cargo install cargo-audit cargo-vet`, install `gitleaks` and `semgrep`, and enable Clippy with `rustup component add clippy`.
3. Make your changes.
4. Run `gitleaks protect --staged --source . --no-banner`, `semgrep scan --config p/default --error --metrics=off <staged-files>` or your repo-local Semgrep config, `npx tsc --noEmit`, `bash ./scripts/check-rust.sh`, and any relevant Rust or Tauri build checks.
5. If your change affects features, architecture, or workflow, update the docs in the same change.
6. Run `npm run docs:check:staged` before committing.
7. If you intentionally need to bypass that gate for one commit, run your commit with `SKIP_DOCS_CHECK=1`.

The repo hooks keep `pre-commit` focused on staged `gitleaks`, staged-file `semgrep`, docs checks, and an automatic patch version bump when feature files are staged. Set `SKIP_DOCS_CHECK=1` to bypass the docs gate when needed, and `SKIP_VERSION_BUMP=1` for docs-only or chore commits. The `pre-push` hook delegates Rust-wide validation to `bash ./scripts/check-rust.sh`, which runs `cargo clippy`, `cargo audit`, and `cargo vet`.

## Roadmap

Planned or still-open items include:

- Composer integration through `ddev composer`
- file import support to complement database import/export
- environment variable editing alongside config editing
- keyboard shortcuts for faster project navigation and actions

For the current status of tracked work, see [TODO.md](./TODO.md).

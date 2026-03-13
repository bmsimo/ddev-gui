#!/usr/bin/env bash
set -euo pipefail

repo_root="$(git rev-parse --show-toplevel)"
cd "$repo_root"

if ! command -v codex >/dev/null 2>&1; then
  echo "codex CLI not found on PATH." >&2
  exit 1
fi

mode="staged"
range_spec=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --staged)
      mode="staged"
      shift
      ;;
    --head)
      mode="head"
      shift
      ;;
    --range)
      if [[ $# -lt 2 ]]; then
        echo "Usage: scripts/update-docs-with-codex.sh [--staged|--head|--range <diffspec>]" >&2
        exit 2
      fi
      mode="range"
      range_spec="$2"
      shift 2
      ;;
    *)
      echo "Usage: scripts/update-docs-with-codex.sh [--staged|--head|--range <diffspec>]" >&2
      exit 2
      ;;
  esac
done

if [[ "$mode" == "staged" ]]; then
  diff_text="$(git diff --cached -- . ':(exclude)package-lock.json' ':(exclude)pnpm-lock.yaml')"
  diff_label="the staged diff"
elif [[ "$mode" == "head" ]]; then
  if git rev-parse --verify HEAD^ >/dev/null 2>&1; then
    diff_text="$(git diff HEAD^ HEAD -- . ':(exclude)package-lock.json' ':(exclude)pnpm-lock.yaml')"
  else
    diff_text="$(git diff-tree -p --root HEAD -- . ':(exclude)package-lock.json' ':(exclude)pnpm-lock.yaml')"
  fi
  diff_label="the last commit diff"
else
  diff_text="$(git diff "$range_spec" -- . ':(exclude)package-lock.json' ':(exclude)pnpm-lock.yaml')"
  diff_label="the diff for range $range_spec"
fi

if [[ -z "$diff_text" ]]; then
  echo "No diff found for $diff_label." >&2
  exit 0
fi

prompt_file="$(mktemp)"
cleanup() {
  rm -f "$prompt_file"
}
trap cleanup EXIT

cat >"$prompt_file" <<EOF
Use the docs-maintenance skill at .agents/skills/docs-maintenance/SKILL.md.

Inspect $diff_label below and update repository documentation if needed. Apply the edits directly in the working tree.

Rules:
- Update only docs genuinely affected by the diff.
- Prefer AGENTS.md for architecture/current behavior, TODO.md for roadmap status, PLAN.md only if long-lived planning text is now inaccurate.
- Keep changes concise and factual.
- Do not modify source code in src/ or src-tauri/.
- Summarize exactly which docs changed and why.

Diff:

$diff_text
EOF

codex exec \
  --sandbox workspace-write \
  -C "$repo_root" \
  - <"$prompt_file"

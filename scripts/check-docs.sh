#!/usr/bin/env bash
set -euo pipefail

if [[ "${SKIP_DOCS_CHECK:-0}" == "1" ]]; then
  echo "docs-check: skipped because SKIP_DOCS_CHECK=1."
  exit 0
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
        echo "Usage: scripts/check-docs.sh [--staged|--head|--range <diffspec>]" >&2
        exit 2
      fi
      mode="range"
      range_spec="$2"
      shift 2
      ;;
    *)
      echo "Usage: scripts/check-docs.sh [--staged|--head|--range <diffspec>]" >&2
      exit 2
      ;;
  esac
done

readonly DOC_FILES_REGEX='^(AGENTS\.md|TODO\.md|PLAN\.md|CLAUDE\.md|README(\.md)?$|docs/)'
readonly FEATURE_FILES_REGEX='^(src/|src-tauri/|package\.json$|vite\.config\.ts$|tsconfig\.json$)'

if [[ "$mode" == "staged" ]]; then
  changed_files="$(git diff --cached --name-only --diff-filter=ACMR)"
elif [[ "$mode" == "range" ]]; then
  changed_files="$(git diff --name-only --diff-filter=ACMR "$range_spec")"
else
  if git rev-parse --verify HEAD^ >/dev/null 2>&1; then
    changed_files="$(git diff --name-only --diff-filter=ACMR HEAD^ HEAD)"
  else
    changed_files="$(git diff-tree --no-commit-id --name-only -r HEAD)"
  fi
fi

if [[ -z "$changed_files" ]]; then
  echo "docs-check: no changed files to inspect."
  exit 0
fi

feature_files="$(printf '%s\n' "$changed_files" | grep -E "$FEATURE_FILES_REGEX" || true)"

if [[ -z "$feature_files" ]]; then
  echo "docs-check: no feature files changed."
  exit 0
fi

doc_files="$(printf '%s\n' "$changed_files" | grep -E "$DOC_FILES_REGEX" || true)"

if [[ -n "$doc_files" ]]; then
  echo "docs-check: feature files and docs are both updated."
  exit 0
fi

cat >&2 <<EOF
docs-check: feature files changed without a staged documentation update.

Changed feature files:
$(printf '%s\n' "$feature_files" | sed 's/^/  - /')

Stage one of these when the change affects docs:
  - AGENTS.md
  - TODO.md
  - PLAN.md
  - CLAUDE.md
  - README.md
  - docs/*

If this was an internal-only code change, add the relevant doc update or split the commit.
EOF

exit 1

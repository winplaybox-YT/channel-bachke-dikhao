#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
sha="$(node -p 'require("./versions.json")["remotion-live"]')"
live="${LIVE_REPO_DIR:-$root/../remotion-pinned-read}"
out="$root/output"
case "${1:-}" in
  narration) dir="$out/narration-$sha"; paths=(scripts/narration/narrate.py scripts/telegram/kokoro.py) ;;
  full) dir="$out/remotion-$sha"; paths=() ;;
  *) echo "usage: $0 narration|full" >&2; exit 1 ;;
esac
if [ ! -f "$dir/.pinned-source" ]; then
  if ! git -C "$live" cat-file -e "$sha^{commit}" 2>/dev/null; then
    live="$out/remotion-ref"
    git init -q "$live"
    git -C "$live" fetch -q --depth 1 https://github.com/Winplaybox/Remotion.git "$sha"
  fi
  mkdir -p "$dir"
  git -C "$live" archive "$sha" "${paths[@]}" | tar -x -C "$dir"
  touch "$dir/.pinned-source"
fi
printf '%s\n' "$dir"

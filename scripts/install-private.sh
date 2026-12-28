#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT
cd "$root"
readarray -t pins < <(node -e 'const v = require("./versions.json"); console.log(v["video-core"]); console.log(v.style.repo); console.log(v.style.ref);')

checkout() {
  local repo="$1" sha="$2" local_dir="$3" dir="$out/${1##*/}" url="https://github.com/$1.git" token
  if [ -f "$local_dir/package.json" ] && [ "$(git -C "$local_dir" rev-parse HEAD)" = "$sha" ] \
    && git -C "$local_dir" diff --quiet HEAD --; then
    printf '%s\n' "$local_dir"
    return
  fi
  git init -q "$dir"
  if ! GIT_TERMINAL_PROMPT=0 git -C "$dir" fetch -q --depth 1 "$url" "$sha"; then
    token="${WINPLAYBOX_PRIVATE_TOKEN:-${GH_DISPATCH_TOKEN:-}}"
    [ -n "$token" ] || { echo "Cannot fetch $repo at $sha without a private repo token" >&2; return 1; }
    GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=http.extraHeader \
      GIT_CONFIG_VALUE_0="AUTHORIZATION: basic $(printf 'x-access-token:%s' "$token" | base64 -w0)" \
      GIT_TERMINAL_PROMPT=0 git -C "$dir" fetch -q --depth 1 "$url" "$sha"
  fi
  git -C "$dir" -c advice.detachedHead=false checkout -q FETCH_HEAD
  printf '%s\n' "$dir"
}

core="$(checkout winplaybox-YT/video-core "${pins[0]}" "${VIDEO_CORE_DIR:-$root/../video-core-yt}")"
style="$(checkout "${pins[1]}" "${pins[2]}" "${STYLE_DIR:-$root/../style-stickman-survival}")"
(cd "$core" && { [ -d node_modules ] || npm ci --no-audit --no-fund --silent; } && npm run build && npm pack --silent --pack-destination "$out")
(cd "$style" && { [ -d node_modules ] || npm ci --no-audit --no-fund --silent; } && npm install --no-save --no-audit --no-fund --silent "$out"/winplaybox-video-core-*.tgz && npm run build && npm pack --silent --pack-destination "$out")
npm install --no-save --no-audit --no-fund --silent "$out"/*.tgz
npx --no-install video-core-assets public >/dev/null
printf 'installed: %s\n' "$(basename -a "$out"/*.tgz | tr '\n' ' ')"

#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
out="$root/output/golden"
mkdir -p "$out"
legacy="$(scripts/legacy.sh full)"
[ -d "$legacy/node_modules" ] || (cd "$legacy" && npm ci --no-audit --no-fund >&2)
tsx="$root/node_modules/.bin/tsx"
remotion="$root/node_modules/.bin/remotion"
legacy_remotion="$legacy/node_modules/.bin/remotion"
node scripts/legacy-fixtures.cjs "$legacy" > "$out/legacy-posts.json"
cmp tests/golden/posts.json "$out/legacy-posts.json"
echo "✓ legacy fixture data verified against pinned Remotion"
for n in 1 2 3 4 5; do
  date="$(node -p "require('./tests/golden/posts.json').posts[$n - 1].date")"
  tag="$(printf 'post-%03d' "$n")"
  ours="$root/output/bachke-dikhao/$tag"
  PUBLISH_MODE=dry "$tsx" scripts/post.ts --n "$n" --prepare-only
  mkdir -p "$legacy/public/audio/bachke-dikhao/$tag"
  cp "$root/public/audio/bachke-dikhao/$tag/"*.wav "$legacy/public/audio/bachke-dikhao/$tag/"
  (cd "$legacy" && "$tsx" scripts/post.ts --channel bachke-dikhao --date "$date" --dry)
  cmp "$legacy/output/bachke-dikhao/$tag.meta.json" "$ours/meta.json"
  cmp "$legacy/output/bachke-dikhao/$tag.json" "$ours/props.json"
  node -e 'const fs = require("node:fs"); const p = require(process.argv[1]).posts[Number(process.argv[2]) - 1]; if (fs.readFileSync(process.argv[3], "utf8") !== JSON.stringify(p.answer)) process.exit(1)' "$out/legacy-posts.json" "$n" "$ours/answer.json"
  echo "✓ post $n props, metadata and answer byte-equal"
done
"$remotion" bundle src/index.tsx --out-dir "$out/bundle" --log=error >"$out/bundle.log" 2>&1 || { tail -60 "$out/bundle.log"; exit 1; }
(cd "$legacy" && "$legacy_remotion" bundle apps/studio/src/remotion/index.ts --out-dir "$out/legacy-bundle" --log=error) >"$out/legacy-bundle.log" 2>&1 || { tail -60 "$out/legacy-bundle.log"; exit 1; }

echo '| Post | Contract | Frames (old/new) | Seconds (old/new) | Min SSIM | Mean SSIM | Old LUFS | New LUFS | Metadata and answer |'
echo '| --- | --- | --- | --- | --- | --- | --- | --- | --- |'
fail=0
for n in 1 2 3 4 5; do
  tag="$(printf 'post-%03d' "$n")"
  ours="$root/output/bachke-dikhao/$tag"
  flags=(--crf=23 --image-format=jpeg --pixel-format=yuv420p --codec=h264 --concurrency="${RENDER_CONCURRENCY:-4}" --log=error)
  "$remotion" render "$out/bundle" EpicBharatSaga "$out/new-$n.mp4" --props="$ours/props.json" "${flags[@]}" >"$out/new-$n.log" 2>&1 || { tail -40 "$out/new-$n.log"; exit 1; }
  "$legacy_remotion" render "$out/legacy-bundle" EpicBharatSaga "$out/old-$n.mp4" --props="$legacy/output/bachke-dikhao/$tag.json" "${flags[@]}" >"$out/old-$n.log" 2>&1 || { tail -40 "$out/old-$n.log"; exit 1; }
  "$tsx" scripts/compare-video.ts "$n" "$out/old-$n.mp4" "$out/new-$n.mp4" "$out" || fail=1
done
if [ "$fail" -ne 0 ]; then
  echo "✗ Golden gate failed; see $out/post-*.json for individual checks." >&2
  exit 1
fi
echo '✓ All five authored riddles passed full-video golden parity'

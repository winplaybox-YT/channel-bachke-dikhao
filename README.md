# channel-bachke-dikhao

Bachke Dikhao has no YouTube channel. This repo has no publisher or publish
schedule. The manual `shadow` workflow renders fixture 1 in dry mode and writes
a QA manifest; it never uploads to a social network.

The five authored riddles and their metadata retain the behavior from
Winplaybox/Remotion at `e6d70e27df40fb98cee6d5f266030c1a1c4d1bfc`. The legacy
2099 start date and 19:45 IST slot are preserved for numbering and parity, not
activation. Posts 6 and later fail closed.

```sh
npm ci
npm run private
npm run check
./scripts/golden.sh
npm run post -- --n 1
```

Rendering requires ffmpeg, ffprobe and Python with `kokoro-onnx==0.4.9`,
`soundfile==0.13.1` and `edge-tts==7.4.2`. Set `PYTHON` to use a virtual environment. Narration uses the
pinned Remotion implementation and falls back from Kokoro to Edge without
using a Gemini key.

The private package installer uses exact refs from `versions.json`, from clean
sibling checkouts or via `WINPLAYBOX_PRIVATE_TOKEN`. Private packages, copied
assets, and render outputs are ignored and are not exposed as workflow artifacts.

The golden check renders all five legacy fixtures on both engines, using the
same generated narration for each pair so TTS variation does not affect scene
timing. It compares metadata and answers byte for byte and records contract,
duration, per-frame SSIM and integrated loudness under `output/golden/`. It
measures the original mix without altering it. Loudness passes when the new
render is between −15 and −13 LUFS or within 1 LU of the legacy render.
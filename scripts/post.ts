import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { answer, CHANNEL, meta, resolve } from "../src/channel";
import { dateOfPost, postNumber, slotTimeISO } from "../src/schedule";
import { narrateArgs } from "../src/voice";
import { probe, qaVideo } from "../src/qa";
import { runDryPost } from "../src/shadow";

const args = process.argv.slice(2);
const arg = (k: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const n = arg("n") ? Number(arg("n")) : arg("date") ? postNumber(arg("date")!, Number(arg("slot") ?? 0)) : NaN;
const write = (file: string, value: unknown) => fs.writeFileSync(file, JSON.stringify(value, null, 2));

runDryPost(process.env.PUBLISH_MODE, n, (post) => ({
  props: resolve(post), meta: meta(post), answer: answer(post), date: dateOfPost(post),
}), (post) => {
  const tag = `post-${String(n).padStart(3, "0")}`;
  const out = path.resolve("output", CHANNEL.id, tag);
  fs.mkdirSync(out, { recursive: true });
  const spec = path.join(out, "narration.json");
  const audioDir = path.join("public", "audio", CHANNEL.id, tag);
  const lines = post.props.scenes.map((s, i) => ({ file: `scene-${i + 1}.wav`, text: s.narration }));
  write(spec, lines);
  const narration = execFileSync("bash", ["scripts/legacy.sh", "narration"], { encoding: "utf8" }).trim();
  const env = { ...process.env };
  delete env.GEMINI_API_KEY;
  execFileSync(process.env.PYTHON || "python3", [
    path.join(narration, "scripts/narration/narrate.py"), "--channel", CHANNEL.id, "--n", String(n),
    "--spec", spec, "--out-dir", audioDir, ...narrateArgs(n),
  ], { env, stdio: "inherit" });
  post.props.scenes.forEach((s, i) => {
    const audio = `audio/${CHANNEL.id}/${tag}/${lines[i]!.file}`;
    const duration = Number(probe(path.join("public", audio)).format.duration);
    if (!(duration > 0)) throw new Error(`missing or empty narration: ${audio}`);
    s.audio = audio;
    const need = Math.round((duration + 0.4) * 10) / 10;
    if (need > s.seconds) s.seconds = need;
  });
  const propsFile = path.join(out, "props.json");
  write(propsFile, post.props);
  const publishAt = slotTimeISO(post.date, CHANNEL.slots[0]);
  write(path.join(out, "meta.json"), { ...post.meta, publishAt, channel: CHANNEL.id, n });
  write(path.join(out, "answer.json"), post.answer);
  if (args.includes("--prepare-only")) return;

  const video = path.join(out, "video.mp4");
  execFileSync("npx", [
    "--no-install", "remotion", "render", "src/index.tsx", CHANNEL.composition, video, `--props=${propsFile}`,
    "--crf=23", "--image-format=jpeg", "--pixel-format=yuv420p", "--codec=h264", "--log=error",
  ], { stdio: "inherit" });
  const contract = probe(video);
  qaVideo(contract);
  write(path.join(out, "manifest.json"), { channel: CHANNEL.id, n, date: post.date, slot: 0, publishAt, mode: "dry", contract });
  console.log(`✓ ${CHANNEL.id} #${n} ${post.date} (dry, not uploaded): ${post.meta.title}`);
});

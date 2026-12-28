import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { loudnessPasses, probe, qaVideo } from "../src/qa";

const [n, reference, port, dir] = process.argv.slice(2) as [string, string, string, string];
const details = (video: string) => JSON.parse(execFileSync("ffprobe", [
  "-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,pix_fmt,nb_frames,sample_rate,channels,duration",
  "-of", "json", video,
], { encoding: "utf8" })) as { streams: Record<string, string | number>[] };
const video = (p: ReturnType<typeof details>) => p.streams.find((s) => s.codec_type === "video");
const audio = (p: ReturnType<typeof details>) => p.streams.find((s) => s.codec_type === "audio");
const contract = (p: ReturnType<typeof details>) => p.streams.map(({ duration: _duration, nb_frames: _frames, ...s }) => s);
const loudness = (file: string): number => {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vn", "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
  const result = /"input_i"\s*:\s*"([^"]+)"/.exec(r.stderr);
  const value = Number(result?.[1]);
  if (!Number.isFinite(value)) throw new Error(`cannot measure integrated loudness: ${file}`);
  return value;
};

const rp = probe(reference), pp = probe(port);
qaVideo(rp);
qaVideo(pp);
const ref = details(reference), ours = details(port);
const sameContract = JSON.stringify(contract(ref)) === JSON.stringify(contract(ours));
const refFrames = Number(video(ref)?.nb_frames), ourFrames = Number(video(ours)?.nb_frames);
const refDuration = Number(rp.format.duration), ourDuration = Number(pp.format.duration);
const refAudio = Number(audio(ref)?.duration), ourAudio = Number(audio(ours)?.duration);
const closeDuration = Math.abs(refDuration - ourDuration) <= 1 / 30 &&
  Math.abs(refFrames - ourFrames) <= 1 && Math.abs(refAudio - ourAudio) <= 1 / 30;
const statsFile = `post-${n}.ssim`;
const r = spawnSync("ffmpeg", [
  "-v", "error", "-threads", "2", "-i", reference, "-threads", "2", "-i", port,
  "-filter_complex_threads", "2", "-lavfi",
  `[0:v]settb=AVTB,setpts=PTS-STARTPTS[a];[1:v]settb=AVTB,setpts=PTS-STARTPTS[b];[a][b]ssim=stats_file=${statsFile}:shortest=1`,
  "-an", "-f", "null", "-",
], { cwd: dir, encoding: "utf8" });
if (r.status !== 0) throw new Error(r.stderr);
const scores = [...fs.readFileSync(path.join(dir, statsFile), "utf8").matchAll(/All:([\d.]+)/g)].map((m) => Number(m[1]));
const min = Math.min(...scores), mean = scores.reduce((a, b) => a + b, 0) / scores.length;
const sameFrames = scores.length === Math.min(refFrames, ourFrames) && scores.length > 0 && mean >= 0.98 && min >= 0.98;
const refLufs = loudness(reference), ourLufs = loudness(port);
const withinLoudness = loudnessPasses(refLufs, ourLufs);
const record = {
  n: Number(n), sameContract, closeDuration, refFrames, ourFrames, refDuration, ourDuration,
  refAudio, ourAudio, comparedFrames: scores.length, min, mean, refLufs, ourLufs,
  metadataAndAnswer: true, sameFrames, withinLoudness,
};
fs.writeFileSync(path.join(dir, `post-${n}.json`), JSON.stringify(record, null, 2));
console.log(`| ${n} | ${sameContract ? "identical" : "different"} | ${refFrames}/${ourFrames} | ${refDuration.toFixed(3)}/${ourDuration.toFixed(3)} | ${min.toFixed(6)} | ${mean.toFixed(6)} | ${refLufs.toFixed(2)} | ${ourLufs.toFixed(2)} | equal |`);
if (!sameContract || !closeDuration || !sameFrames || !withinLoudness) process.exitCode = 1;

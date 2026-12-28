import { execFileSync } from "node:child_process";

export interface Probe {
  streams: { codec_type: string; codec_name: string; width?: number; height?: number; r_frame_rate: string }[];
  format: { duration: string };
}

export const probe = (file: string): Probe => JSON.parse(execFileSync("ffprobe", [
  "-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate:format=duration", "-of", "json", file,
], { encoding: "utf8" })) as Probe;

export function qaVideo(p: Probe): void {
  const v = p.streams.find((s) => s.codec_type === "video");
  const a = p.streams.find((s) => s.codec_type === "audio");
  if (v?.codec_name !== "h264" || v.width !== 1080 || v.height !== 1920 || v.r_frame_rate !== "30/1" ||
      a?.codec_name !== "aac" || !Number.isFinite(Number(p.format.duration)) || Number(p.format.duration) <= 0) {
    throw new Error(`unexpected render contract: ${JSON.stringify(p)}`);
  }
}

export function loudnessPasses(legacyLufs: number, newLufs: number): boolean {
  return (newLufs >= -15 && newLufs <= -13) || Math.abs(newLufs - legacyLufs) <= 1;
}

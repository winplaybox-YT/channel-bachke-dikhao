import { dateOfPost } from "./schedule";

export type TtsEngine = "kokoro" | "gemini" | "edge";
export interface VoiceProfile {
  engines: TtsEngine[];
  kokoro: string;
  kokoroSpeed: number;
  gemini: string;
  geminiStyle: string;
  edge: string;
  edgeRate: string;
}

export const VOICE_SWITCH_DATE = "2026-11-15";
const CHAIN: TtsEngine[] = ["kokoro", "gemini", "edge"];

export const CHASE_COMMENTATOR: VoiceProfile = {
  engines: CHAIN, kokoro: "hm_psi", kokoroSpeed: 1.08, gemini: "Fenrir",
  geminiStyle: "Say this in Hindi like an excited street-race commentator — high energy, punchy, building suspense", edge: "hi-IN-MadhurNeural", edgeRate: "+5%"
};

export function voiceProfileFor(n: number): VoiceProfile | null {
  let date: string;
  try { date = dateOfPost(n); } catch { return CHASE_COMMENTATOR; }
  return date >= VOICE_SWITCH_DATE ? CHASE_COMMENTATOR : null;
}

export function narrateArgs(n: number): string[] {
  const v = voiceProfileFor(n);
  const legacy = process.env.EDGE_TTS_VOICE || "hi-IN-MadhurNeural";
  if (!v) return ["--engine", "edge", "--edge-voice", legacy];
  return ["--engine", "auto", "--engines", v.engines.join(","), "--kokoro-voice", v.kokoro, "--kokoro-speed", String(v.kokoroSpeed),
    "--gemini-voice", v.gemini, "--gemini-style", v.geminiStyle, "--edge-voice", v.edge, `--edge-rate=${v.edgeRate}`];
}

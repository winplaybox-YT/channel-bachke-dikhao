export const ID = "bachke-dikhao";
export const START_DATE = "2099-01-01";
export const SLOTS = ["19:45"] as const;
export const AUTO_PUBLISH = false;

const envKey = ID.toUpperCase().replace(/-/g, "_");

export function repoVar(key: string): string | undefined {
  if (process.env[key]) return process.env[key];
  try {
    const v = (JSON.parse(process.env.REPO_VARS || "{}") as Record<string, unknown>)[key];
    return typeof v === "string" && v ? v : undefined;
  } catch { return undefined; }
}

export const startDateOf = (): string => repoVar(`START_${envKey}`) || START_DATE;

export function isLive(now = Date.now()): boolean {
  const until = repoVar(`PAUSE_${envKey}_UNTIL`);
  if (until) {
    const t = Date.parse(until);
    if (!isNaN(t) && now < t) return false;
  }
  const v = repoVar(`LIVE_${envKey}`);
  if (v === "false") return false;
  if (v === "true") return true;
  return AUTO_PUBLISH;
}

function dayNumber(date: string): number {
  const startDate = startDateOf();
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const target = Date.parse(`${date}T00:00:00Z`);
  const d = Math.round((target - start) / 86_400_000) + 1;
  if (d < 1) throw new Error(`${ID}: ${date} is before startDate ${startDate}`);
  return d;
}

export function postNumber(date: string, slot: number): number {
  const slots = SLOTS.length;
  if (slot < 0 || slot >= slots) throw new Error(`${ID}: slot ${slot} out of range 0..${slots - 1}`);
  return (dayNumber(date) - 1) * slots + slot + 1;
}

export function dateOfPost(n: number): string {
  const day = Math.floor((n - 1) / SLOTS.length) + 1;
  return new Date(Date.parse(`${startDateOf()}T00:00:00Z`) + (day - 1) * 86_400_000).toISOString().slice(0, 10);
}

export function slotTimeISO(date: string, hhmm: string): string {
  return new Date(`${date}T${hhmm}:00+05:30`).toISOString();
}

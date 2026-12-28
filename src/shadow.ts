export function assertDry(mode = "dry"): void {
  if ((mode || "dry") !== "dry") throw new Error("PUBLISH_MODE must be dry; Bachke Dikhao has no publisher");
}

export function runDryPost<T, R>(mode: string | undefined, n: number, resolve: (n: number) => T, render: (post: T) => R): R {
  assertDry(mode);
  if (!Number.isInteger(n) || n < 1) throw new Error("pass --n with a positive integer post number");
  return render(resolve(n));
}

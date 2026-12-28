import { execFileSync } from "node:child_process";
import { dateOfPost, postNumber, slotTimeISO } from "../src/schedule";

test("uses a daily 19:45 IST slot from the legacy start date", () => {
  expect(postNumber("2099-01-02", 0)).toBe(2);
  expect(dateOfPost(2)).toBe("2099-01-02");
  expect(slotTimeISO("2099-01-02", "19:45")).toBe("2099-01-02T14:15:00.000Z");
});

test("due does not schedule a post, even when the legacy live variable is set", () => {
  const due = execFileSync(process.execPath, [require.resolve("tsx/cli"), "scripts/due.ts", "--from", "2099-01-02T14:00:00.000Z"], {
    encoding: "utf8", env: { ...process.env, LIVE_BACHKE_DIKHAO: "true", PUBLISH_MODE: "dry" },
  });
  expect(JSON.parse(due)).toEqual({ include: [] });
});

test("rejects dates before the channel starts and nonexistent slots", () => {
  expect(() => postNumber("2098-12-31", 0)).toThrow("before startDate");
  expect(() => postNumber("2099-01-01", 1)).toThrow("slot 1 out of range");
});

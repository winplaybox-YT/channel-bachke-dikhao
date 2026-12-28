import golden from "./golden/posts.json";
import { answer, meta, resolve } from "../src/channel";
import { dateOfPost, isLive, postNumber, slotTimeISO, SLOTS } from "../src/schedule";
import { narrateArgs } from "../src/voice";

test("the default live state matches the pinned Remotion config", () => {
  expect(isLive()).toBe(golden.isLive);
});

test.each(golden.posts)("Remotion parity for post $n", (p) => {
  expect(dateOfPost(p.n)).toBe(p.date);
  expect(postNumber(p.date, 0)).toBe(p.postNumber);
  expect(slotTimeISO(p.date, SLOTS[0])).toBe(p.slotTimeISO);
  if ("error" in p) {
    expect(() => meta(p.n)).toThrow(new Error(p.error));
    expect(() => answer(p.n)).toThrow(new Error(p.error));
    expect(() => resolve(p.n)).toThrow(new Error(p.error));
  } else {
    expect(JSON.stringify(meta(p.n))).toBe(JSON.stringify(p.meta));
    expect(meta(p.n)).not.toHaveProperty("madeForKids");
    expect(Buffer.from(answer(p.n))).toEqual(Buffer.from(p.answer));
    expect(narrateArgs(p.n)).toEqual(p.voice);
  }
});

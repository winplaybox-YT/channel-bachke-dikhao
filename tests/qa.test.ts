import { loudnessPasses } from "../src/qa";

test.each([-15, -14, -13])("accepts %d LUFS even when the legacy mix is quieter", (newLufs) => {
  expect(loudnessPasses(-17.27, newLufs)).toBe(true);
});

test.each([-18, -17, -16])("accepts %d LUFS within 1 LU of legacy", (newLufs) => {
  expect(loudnessPasses(-17, newLufs)).toBe(true);
});

test("rejects loudness outside both ranges or without a new reading", () => {
  expect(loudnessPasses(-17, -18.01)).toBe(false);
  expect(loudnessPasses(-17, -12.99)).toBe(false);
  expect(loudnessPasses(-17, NaN)).toBe(false);
});

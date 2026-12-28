require("tsx/cjs");
const path = require("node:path");
const legacy = path.resolve(process.argv[2]);
const id = "bachke-dikhao";
const { CHANNELS, dateOfPost, isLive, postNumber, slotTimeISO } = require(path.join(legacy, "channels/channels.ts"));
const { narrateArgs } = require(path.join(legacy, "channels/voices.ts"));
const channel = CHANNELS[id];
const posts = Array.from({ length: 60 }, (_, i) => {
  const n = i + 1;
  const date = dateOfPost(id, n);
  const schedule = { n, date, postNumber: postNumber(id, date, 0), slotTimeISO: slotTimeISO(date, channel.slots[0]) };
  try {
    return { ...schedule, meta: channel.meta(n), answer: channel.answer(n), voice: narrateArgs(id, n) };
  } catch (error) {
    return { ...schedule, error: error.message };
  }
});
process.stdout.write(JSON.stringify({ isLive: isLive(id), posts }, null, 2) + "\n");

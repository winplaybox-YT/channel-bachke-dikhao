import { stickRiddleAnswer, stickRiddleForDay, stickRiddleMeta } from "../content/stickman/riddles";
import { AUTO_PUBLISH, ID, SLOTS, START_DATE } from "./schedule";

export const CHANNEL = {
  id: ID,
  name: "Bachke Dikhao",
  composition: "EpicBharatSaga",
  startDate: START_DATE,
  slots: SLOTS,
  narrated: true,
  fitScenesToVoice: true,
  autoPublish: AUTO_PUBLISH,
  youtubeTokenSecret: "YT_TOKEN_BACHKE_DIKHAO",
  metaSecretPrefix: "META_BACHKE_DIKHAO",
  youtubeHandle: "@BachkeDikhao",
  pinterestSecretPrefix: "PINTEREST_BACHKE_DIKHAO",
  resolve: (n: number) => stickRiddleForDay(n),
  meta: (n: number) => stickRiddleMeta(n),
  answer: (n: number) => stickRiddleAnswer(n),
  answerInNextFrom: 1
} as const;

export const { resolve, meta, answer } = CHANNEL;

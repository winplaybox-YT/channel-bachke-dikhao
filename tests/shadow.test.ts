import { qaVideo, type Probe } from "../src/qa";
import { runDryPost } from "../src/shadow";

const video: Probe = {
  streams: [
    { codec_type: "video", codec_name: "h264", width: 1080, height: 1920, r_frame_rate: "30/1" },
    { codec_type: "audio", codec_name: "aac", r_frame_rate: "0/0" },
  ],
  format: { duration: "29.5" },
};

test("dry shadow resolves fixture 1, renders it and checks its manifest contract", () => {
  const resolve = jest.fn((n: number) => ({ n }));
  const render = jest.fn((post: { n: number }) => {
    qaVideo(video);
    return { ...post, mode: "dry" };
  });
  expect(runDryPost(undefined, 1, resolve, render)).toEqual({ n: 1, mode: "dry" });
  expect(resolve).toHaveBeenCalledWith(1);
  expect(render).toHaveBeenCalledWith({ n: 1 });
});

test("missing posts and non-dry mode never start a render", () => {
  const resolve = jest.fn(() => { throw new Error("not written"); });
  const render = jest.fn();
  expect(() => runDryPost("live", 1, resolve, render)).toThrow("must be dry");
  expect(() => runDryPost("dry", NaN, resolve, render)).toThrow("positive integer");
  expect(resolve).not.toHaveBeenCalled();
  expect(() => runDryPost("dry", 6, resolve, render)).toThrow("not written");
  expect(render).not.toHaveBeenCalled();
});

test("shadow fails on a render without the required audio track", () => {
  const noAudio = { ...video, streams: video.streams.slice(0, 1) };
  expect(() => runDryPost("dry", 1, (n) => n, () => qaVideo(noAudio))).toThrow("unexpected render contract");
});

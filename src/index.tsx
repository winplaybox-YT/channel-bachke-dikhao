import React from "react";
import { Composition, registerRoot } from "remotion";
import { MASTER_VIDEO } from "@winplaybox/video-core/core";
import {
  calculateStoryDioramaMetadata, StoryDioramaComposition, StoryDioramaSchema, storyDioramaDuration,
} from "@winplaybox/style-stickman-survival";
import { CHANNEL, resolve } from "./channel";

const demo = resolve(1);
const Root: React.FC = () => (
  <Composition
    id={CHANNEL.composition}
    component={StoryDioramaComposition}
    schema={StoryDioramaSchema}
    width={MASTER_VIDEO.width}
    height={MASTER_VIDEO.height}
    fps={MASTER_VIDEO.fps}
    durationInFrames={storyDioramaDuration(demo)}
    defaultProps={demo}
    calculateMetadata={calculateStoryDioramaMetadata}
  />
);
registerRoot(Root);

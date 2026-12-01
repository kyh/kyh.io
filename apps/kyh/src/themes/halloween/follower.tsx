"use client";

import { useSvgId } from "#/lib/svg-id.ts";
import { Stage } from "../follower/stage.tsx";
import { INK, ShadeDots, townColor } from "../piece.tsx";
import { ghost } from "./ghost.ts";
import { SQUINT_WIDTH } from "./face.ts";

const BOX = 140;

export const Follower = () => {
  const id = useSvgId("ghost");

  return (
    <Stage creature={ghost} box={{ height: BOX, width: BOX, x: -BOX / 2, y: -BOX / 2 }}>
      <defs>
        <ShadeDots id={`${id}-dots`} size={1} />
      </defs>
      <path data-part="body" style={{ fill: townColor("white") }} />
      <path data-part="shade" style={{ fill: townColor("whiteShade") }} />
      <path data-part="shade" fill={`url(#${id}-dots)`} />
      <path data-part="creases" style={{ fill: "none", stroke: INK, strokeWidth: 0.9 }} />
      <path data-part="body" style={{ fill: "none", stroke: INK, strokeWidth: 1.4 }} />
      <path data-part="cheeks" style={{ fill: townColor("accentPink") }} />
      <path data-part="eyes" style={{ fill: townColor("screen") }} />
      <path data-part="mouth" style={{ fill: townColor("screen") }} />
      <path data-part="shine" style={{ fill: townColor("white") }} />
      <path
        data-part="squints"
        style={{ fill: "none", stroke: townColor("screen"), strokeWidth: SQUINT_WIDTH }}
      />
    </Stage>
  );
};

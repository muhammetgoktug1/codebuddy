"use client";

import { useEffect, useRef } from "react";

// Utils
import { drawBuddy, SPRITE_COLS, SPRITE_ROWS } from "@/utils/sprite";

const IDLE = { state: "idle", facing: "right", moving: false, airborne: false, mood: "normal" };

const Sprite = ({ color, pose, frame = 1, px = 6, className }) => {
  const canvas = useRef();

  useEffect(() => {
    const ctx = canvas.current.getContext("2d");
    ctx.clearRect(0, 0, canvas.current.width, canvas.current.height);
    drawBuddy(ctx, { color, pose: { ...IDLE, ...pose }, frame, px });
  }, [color, pose, frame, px]);

  return <canvas ref={canvas} className={className} width={SPRITE_COLS * px} height={SPRITE_ROWS * px} />;
};

export default Sprite;

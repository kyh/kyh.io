"use client";

import dynamic from "next/dynamic";

export const FigureCanvas = dynamic(
  async () => {
    const { FigurePhysics } = await import("./figure-physics.tsx");

    return FigurePhysics;
  },
  { loading: () => <div className="h-120 w-full" aria-hidden="true" />, ssr: false },
);

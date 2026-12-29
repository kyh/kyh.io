"use client";

import { EasterEggProvider } from "#/easter-eggs/egg-provider.tsx";

import { MultiplayerProvider } from "./multiplayer/provider.tsx";
import { TooltipProvider } from "./tooltip.tsx";

export const Providers = ({ children }: { children: React.ReactNode }) => (
  <TooltipProvider>
    <MultiplayerProvider>
      <EasterEggProvider>{children}</EasterEggProvider>
    </MultiplayerProvider>
  </TooltipProvider>
);

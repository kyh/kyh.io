import { isDevelopment } from "#/components/env.ts";

export const siteConfig = {
  description: "Your feeds as live TV channels of AI-generated video.",
  name: "Autoplay",
  shortName: "Autoplay",
  twitter: "@kaiyuhsu",
  url: isDevelopment ? "http://localhost:3005" : "https://autoplay.kyh.io",
};

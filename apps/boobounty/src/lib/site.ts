import { isDevelopment } from "#/lib/env.ts";

export const siteConfig = {
  description:
    "We send Taiwanese 7s who read r/agi to seduce your employees. If it works, your board finds out before you do.",
  name: "BooBounty",
  tagline: "Honeypot pentesting for AI companies",
  twitter: "@kaiyuhsu",
  url: isDevelopment ? "http://localhost:3006" : "https://www.boobounty.com",
};

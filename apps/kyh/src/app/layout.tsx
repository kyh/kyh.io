import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { GeistSans } from "geist/font/sans";

import { Dock } from "#/components/dock.tsx";
import { Multiplayer } from "#/components/multiplayer/cursors.tsx";
import { Providers } from "#/components/providers.tsx";
import { ThemeScript } from "#/themes/theme-script.tsx";
import { ThemeCorners } from "#/themes/corners.tsx";
import { ThemeDrift } from "#/themes/drift.tsx";
import { ThemeFollower } from "#/themes/follower/index.tsx";
import { ThemeGarland } from "#/themes/garland.tsx";
import { ThemeSky } from "#/themes/sky.tsx";
import { siteConfig } from "#/lib/config.ts";
import { JsonLd, VideoJsonLd } from "#/components/json-ld.tsx";
import { ogVideoOf } from "#/lib/page-metadata.ts";
import { todaysVideo } from "#/lib/todays-video.ts";

import "#/styles/global.css";

/**
 * The defaults every route starts from (a 404 keeps them whole): today's clip
 * as `og:video` and its poster leading `og:image`, as on the homepage.
 */
export const generateMetadata = async () => {
  const video = await todaysVideo();

  return {
    description: siteConfig.description,
    icons: [
      {
        rel: "icon",
        sizes: "96x96",
        type: "image/png",
        url: `${siteConfig.url}/favicon/favicon-96x96.png`,
      },
      {
        rel: "icon",
        type: "image/svg+xml",
        url: `${siteConfig.url}/favicon/favicon.svg`,
      },
      {
        rel: "shortcut icon",
        url: `${siteConfig.url}/favicon/favicon.ico`,
      },
      {
        rel: "apple-touch-icon",
        sizes: "180x180",
        url: `${siteConfig.url}/favicon/apple-touch-icon.png`,
      },
      {
        rel: "manifest",
        url: `${siteConfig.url}/favicon/site.webmanifest`,
      },
    ],
    metadataBase: new URL(siteConfig.url),
    openGraph: {
      description: siteConfig.description,
      images: [video.poster],
      locale: "en-US",
      siteName: siteConfig.name,
      title: siteConfig.title,
      type: "website",
      url: siteConfig.url,
      videos: [ogVideoOf(video)],
    },
    other: {
      "apple-mobile-web-app-title": siteConfig.shortName,
    },
    title: {
      default: siteConfig.title,
      template: `%s | ${siteConfig.name}`,
    },
    twitter: {
      card: "summary_large_image",
      creator: siteConfig.creator,
      description: siteConfig.description,
      images: [video.poster],
      title: siteConfig.title,
    },
  } satisfies Metadata;
};

export const viewport: Viewport = { interactiveWidget: "resizes-content" };

const RootLayout = ({ children }: { children: React.ReactNode }) => (
  <html lang="en" className={GeistSans.className} suppressHydrationWarning>
    <head>
      <ThemeScript />
      <JsonLd />
    </head>
    <body>
      <VideoJsonLd />
      <Providers>
        <div className="blur-header" aria-hidden="true" />
        <ThemeSky />
        <ThemeDrift />
        <ThemeCorners />
        <ThemeGarland />
        <ThemeFollower />
        <Multiplayer />
        <Dock />
        {children}
      </Providers>
      <Analytics />
      <SpeedInsights />
    </body>
  </html>
);

export default RootLayout;

import type { NextConfig } from "next";

import { assetsUrl, isProduction } from "./src/lib/env.ts";

type ImageConfig = NonNullable<NextConfig["images"]>;

type LocalPatterns = NonNullable<ImageConfig["localPatterns"]>;

type RemotePatterns = NonNullable<ImageConfig["remotePatterns"]>;

const getRemotePatterns = () => {
  const remotePatterns: RemotePatterns = [];

  if (assetsUrl !== undefined) {
    const { hostname } = new URL(assetsUrl);

    remotePatterns.push({
      hostname,
      protocol: "https",
    });
  }

  if (!isProduction) {
    remotePatterns.push(
      {
        hostname: "127.0.0.1",
        protocol: "http",
      },
      {
        hostname: "localhost",
        protocol: "http",
      },
    );
  }

  return remotePatterns;
};

const getLocalPatterns = () => {
  const localPatterns: LocalPatterns = [
    {
      pathname: "/assets/**",
    },
  ];

  return localPatterns;
};

const config: NextConfig = {
  /** next dev rewrites AGENTS.md/CLAUDE.md when it detects an agent; we own those files */
  agentRules: false,
  cacheComponents: true,
  headers: async () =>
    await Promise.resolve([
      {
        headers: [
          {
            key: "Vary",
            value:
              "rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept-Encoding, Accept",
          },
        ],
        source: "/",
      },
    ]),
  images: {
    localPatterns: getLocalPatterns(),
    remotePatterns: getRemotePatterns(),
  },
  partialPrefetching: true,
  redirects: async () =>
    await Promise.resolve([
      {
        destination: "/showcase",
        permanent: true,
        source: "/projects",
      },
    ]),
};

export default config;

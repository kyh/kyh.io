import { assetsUrl } from "#/lib/env.ts";

const PLACEHOLDER_URL = "/assets/placeholder.png";

const publicUrl = (key: string) =>
  assetsUrl === undefined ? PLACEHOLDER_URL : `${assetsUrl}/${key}`;

export const getPublicAssetUrl = (path: string) => publicUrl(`projects/${path}`);

export const getPublicFaviconUrl = (path: string) => publicUrl(`favicons/${path}`);

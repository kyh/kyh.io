const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** True under `next dev`; Next inlines `NODE_ENV`, so this also holds in the browser bundle. */
export const isDevelopment = process.env.NODE_ENV === "development";

/** True in a production build or server. */
export const isProduction = process.env.NODE_ENV === "production";

/** Where project images live, or undefined when unset or blank; Next inlines it in the browser bundle. */
export const assetsUrl = text(process.env.NEXT_PUBLIC_ASSETS_URL);

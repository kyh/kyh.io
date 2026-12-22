const unlessBlank = (value: string | undefined) =>
  value === undefined || value.trim() === "" ? undefined : value;

/** True under `next dev`. */
export const isDevelopment = process.env.NODE_ENV === "development";

/** The secret Vercel Cron sends, exactly as set, or undefined when unset or blank. */
export const cronSecret = () => unlessBlank(process.env.CRON_SECRET);

/** The Vercel Blob token, or undefined when unset or blank. */
export const blobToken = () => unlessBlank(process.env.BLOB_READ_WRITE_TOKEN);

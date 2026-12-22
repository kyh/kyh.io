import { z } from "zod";

const databaseUrl = z
  .string()
  .optional()
  .transform((value) => (value !== undefined && URL.canParse(value) ? value : undefined));

const optionalKey = z
  .string()
  .optional()
  .transform((value) => (value !== undefined && value.trim() !== "" ? value : undefined));

const isLocalDatabase = (url: string) => new URL(url).protocol === "file:";

// WARNING: the only gate keeping local dev, build, drizzle-kit and tests off the production database.
const envSchema = z
  .object({
    AI_GATEWAY_API_KEY: z.string().optional(),
    ALLOW_REMOTE_DATABASE: z.literal("1").optional(),
    BETTER_AUTH_SECRET: z.string().optional(),
    TURSO_AUTH_TOKEN: optionalKey,
    TURSO_DATABASE_URL: databaseUrl,
    VERCEL_ENV: z.string().optional(),
    VERCEL_PROJECT_PRODUCTION_URL: z.string().optional(),
    VERCEL_URL: z.string().optional(),
    XAI_API_KEY: z.string().optional(),
  })
  .refine(
    ({ ALLOW_REMOTE_DATABASE, TURSO_DATABASE_URL, VERCEL_ENV }) =>
      TURSO_DATABASE_URL === undefined ||
      isLocalDatabase(TURSO_DATABASE_URL) ||
      VERCEL_ENV === "production" ||
      VERCEL_ENV === "preview" ||
      ALLOW_REMOTE_DATABASE === "1",
    {
      error:
        'A remote TURSO_DATABASE_URL is only accepted on Vercel or with ALLOW_REMOTE_DATABASE=1. Local work uses TURSO_DATABASE_URL="file:local.db" in .env; production credentials live in .env.production.local.',
      path: ["TURSO_DATABASE_URL"],
    },
  );

export const env = envSchema.parse(process.env);

export const databaseConfigured = env.TURSO_DATABASE_URL !== undefined;

/** The database URL; throws while `TURSO_DATABASE_URL` is unset or not a URL. */
export const requireDatabaseUrl = () => {
  if (env.TURSO_DATABASE_URL === undefined) {
    throw new Error(
      'TURSO_DATABASE_URL is unset or not a URL. Set it to "file:local.db" in .env (see .env.example).',
    );
  }

  return env.TURSO_DATABASE_URL;
};

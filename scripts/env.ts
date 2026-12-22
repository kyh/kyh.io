const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** The apps/kyh that `pnpm smoke` drives: SMOKE_URL, else the local dev server. */
export const smokeUrl = () => text(process.env.SMOKE_URL) ?? "http://localhost:3000";

/** Where `pnpm prove` finds each app it drives: PROVE_<APP>_URL, else the app's default dev port. */
export const proveUrls = () => ({
  boobounty: text(process.env.PROVE_BOOBOUNTY_URL) ?? "http://localhost:3006",
  kwadrants: text(process.env.PROVE_KWADRANTS_URL) ?? "http://localhost:5173",
  kyh: text(process.env.PROVE_KYH_URL) ?? "http://localhost:3000",
});

/** A Chromium for `pnpm prove` other than the one Playwright installed, such as a system one. */
export const chromiumPath = () => text(process.env.PROVE_CHROMIUM);

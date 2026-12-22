const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** The apps/kyh that `pnpm smoke` drives: SMOKE_URL, else the local dev server. */
export const smokeUrl = () => text(process.env.SMOKE_URL) ?? "http://localhost:3000";

/** Where `pnpm e2e` finds each app it drives: E2E_<APP>_URL, else the app's default dev port. */
export const e2eUrls = () => ({
  boobounty: text(process.env.E2E_BOOBOUNTY_URL) ?? "http://localhost:3006",
  kwadrants: text(process.env.E2E_KWADRANTS_URL) ?? "http://localhost:5173",
  kyh: text(process.env.E2E_KYH_URL) ?? "http://localhost:3000",
});

/** A Chromium for `pnpm e2e` other than the one Playwright installed, such as a system one. */
export const chromiumPath = () => text(process.env.E2E_CHROMIUM);

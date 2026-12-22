/** The environment the native compiler runs in: this process's, plus what a cross-build sets. */
export const compilerEnv = (extra: Readonly<Record<string, string>> = {}) => ({
  ...process.env,
  ...extra,
});

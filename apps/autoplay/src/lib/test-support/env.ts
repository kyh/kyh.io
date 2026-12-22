/** Points the X client at a test's own server; call it before the first import that reads the env. */
export const pointXApiAt = (url: string) => {
  process.env.X_API_URL = url;
};

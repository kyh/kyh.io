const text = (value: string | undefined) => {
  const trimmed = value?.trim();

  return trimmed === "" ? undefined : trimmed;
};

/** How many external skills to install at once, or undefined when unset or blank. */
export const skillsConcurrency = () => text(process.env.KYH_SKILLS_CONCURRENCY);

/** Whether to leave external skills out: any value but a blank one says so. */
export const skipsExternalSkills = () => text(process.env.KYH_SKILLS_NO_EXTERNAL) !== undefined;

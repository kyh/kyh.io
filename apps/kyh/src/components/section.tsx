import { ScrambleText } from "#/components/animate-text.tsx";
import { HashIcon } from "#/components/icons.tsx";

export const SectionHeading = ({ children, id }: { children: string; id?: string }) => (
  <div className="group -ml-5 flex items-center gap-2">
    {id !== undefined && id !== "" && (
      <a
        href={`#${id}`}
        className="text-foreground-faded hover:text-foreground-highlighted hover:bg-background-hover -m-1 -translate-y-0.75 rounded-sm p-1 opacity-0 transition-[color,background-color,opacity] duration-150 group-hover:opacity-100 focus-visible:opacity-100"
        aria-label={`Link to ${children} section`}
      >
        <HashIcon />
      </a>
    )}
    <ScrambleText
      id={id}
      as="h2"
      trigger="hover"
      className="relative scroll-mt-30 sm:scroll-mt-25"
      data-hat-perch={`title:${children}`}
      data-hat-sits="text"
    >
      {children}
    </ScrambleText>
  </div>
);

interface SectionProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  delay?: number;
}

export const Section = ({ children, className, id, delay = 0 }: SectionProps) => {
  const scrollMarginClasses = id !== undefined && id !== "" ? "scroll-mt-30 sm:scroll-mt-25" : "";

  const combinedClasses = ["flex flex-col gap-4", scrollMarginClasses, className]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="animate-section">
      <section id={id} className={combinedClasses} style={{ animationDelay: `${delay}s` }}>
        {children}
      </section>
    </div>
  );
};

export const Separator = () => <hr className="bg-border h-px border-0" />;

/** Gives pages a real heading outline rather than a flat run of h2s. */
export const SubHeading = ({ children, id }: { children: string; id?: string }) => (
  <h3
    id={id}
    className="text-foreground-highlighted mt-2 scroll-mt-30 text-sm leading-none font-medium sm:scroll-mt-25"
  >
    {children}
  </h3>
);

import { DribbbleIcon, GitHubIcon, LinkedInIcon, TwitterIcon } from "#/components/icons.tsx";
import type { SocialKind } from "#/lib/data.ts";
import { connectLinks } from "#/lib/data.ts";

const icons = {
  dribbble: DribbbleIcon,
  github: GitHubIcon,
  linkedin: LinkedInIcon,
  twitter: TwitterIcon,
} satisfies Record<SocialKind, typeof TwitterIcon>;

export const ConnectList = () => (
  <div className="-mx-2 mt-1 flex flex-col">
    {connectLinks.map((link) => {
      const Icon = icons[link.social];

      return (
        <a
          key={link.label}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          className="list-row"
          data-social={link.social}
        >
          <Icon />
          <span>{link.label}</span>
          <span>{link.value}</span>
        </a>
      );
    })}
  </div>
);

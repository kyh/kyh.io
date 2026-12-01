import type { Token } from "#/app/showcase/_components/city/palette.ts";
import { filled, stroked } from "./ink.ts";

/**
 * A shaded solid named `name`. `id` is the drawing's own (`useSvgId`), whose
 * shade dots are `<id>-dots`. Without `ink` it isn't inked round, for a part
 * that shares an outline drawn under it.
 */
export const Solid = ({
  name,
  id,
  fill,
  shade,
  ink,
}: {
  name: string;
  id: string;
  fill: Token;
  shade: Token;
  ink?: number;
}) => (
  <>
    <clipPath id={`${id}-${name}`}>
      <path data-part={name} />
    </clipPath>
    <path data-part={name} style={filled(shade)} />
    <path data-part={name} fill={`url(#${id}-dots)`} />
    <path data-part={`${name}-lit`} style={filled(fill)} clipPath={`url(#${id}-${name})`} />
    {ink === undefined ? null : <path data-part={name} style={stroked(ink)} />}
  </>
);

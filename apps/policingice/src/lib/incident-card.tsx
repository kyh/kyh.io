import { formatDate } from "#/lib/format.ts";
import { incidentDescription } from "#/lib/incident-seo.ts";
import type { IncidentSummary } from "#/lib/incident-seo.ts";
import { siteName } from "#/lib/site.ts";

export const INCIDENT_CARD_SIZE = { height: 630, width: 1200 };

export const INCIDENT_CARD_ALT = `${siteName} incident report: where, when and what happened, as text`;

const ACCENT = "#a5b4fc";

const COLORS = {
  background: "#0a0a0a",
  description: "#a1a1aa",
  dot: "#ef4444",
  footer: "#71717a",
  kicker: "#d4d4d8",
  text: "#ffffff",
} as const;

const Bracket = ({ x, y }: { x: "left" | "right"; y: "top" | "bottom" }) => (
  <div
    style={{
      [`border${y === "top" ? "Top" : "Bottom"}`]: `5px solid ${ACCENT}`,
      [`border${x === "left" ? "Left" : "Right"}`]: `5px solid ${ACCENT}`,
      [`border${y === "top" ? "Top" : "Bottom"}${x === "left" ? "Left" : "Right"}Radius`]: 10,
      [x]: 56,
      [y]: 56,
      display: "flex",
      height: 56,
      position: "absolute",
      width: 56,
    }}
  />
);

/**
 * The share card for one incident, drawn by `next/og`: place, date and a short
 * description in the site card's look. Text only, never a frame of footage, a
 * thumbnail or a face.
 */
export const IncidentCard = ({ incident }: { incident: IncidentSummary }) => {
  const location = incident.location?.trim() ?? "";
  const place = location === "" ? `Incident #${incident.id}` : location;
  const date = formatDate(incident.incidentDate ?? incident.createdAt);

  return (
    <div
      style={{
        backgroundColor: COLORS.background,
        color: COLORS.text,
        display: "flex",
        flexDirection: "column",
        height: INCIDENT_CARD_SIZE.height,
        justifyContent: "space-between",
        padding: "112px 132px",
        position: "relative",
        width: INCIDENT_CARD_SIZE.width,
      }}
    >
      <Bracket x="left" y="top" />
      <Bracket x="right" y="top" />
      <Bracket x="left" y="bottom" />
      <Bracket x="right" y="bottom" />
      <div style={{ alignItems: "center", display: "flex", fontSize: 26, gap: 14 }}>
        <div
          style={{
            backgroundColor: COLORS.dot,
            borderRadius: 999,
            display: "flex",
            height: 20,
            width: 20,
          }}
        />
        <div style={{ color: COLORS.kicker, display: "flex", letterSpacing: "0.12em" }}>
          INCIDENT REPORT
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>
          {place}
        </div>
        {date !== null && date !== "" ? (
          <div style={{ color: ACCENT, display: "flex", fontSize: 32 }}>{date}</div>
        ) : null}
        <div style={{ color: COLORS.description, display: "flex", fontSize: 30, lineHeight: 1.4 }}>
          {incidentDescription(incident)}
        </div>
      </div>
      <div style={{ color: COLORS.footer, display: "flex", fontSize: 24 }}>
        {siteName} · www.policingice.com
      </div>
    </div>
  );
};

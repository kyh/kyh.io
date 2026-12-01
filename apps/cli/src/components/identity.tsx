import { Box, Text } from "ink";

import { callsign, name, profile } from "../data/content.ts";
import { color } from "../lib/theme.ts";
import { wrapText } from "../lib/utils.ts";
import { Panel } from "./panel.tsx";

interface IdentityProps {
  hero: string;
  innerWidth: number;
}

export const Identity = ({ hero, innerWidth }: IdentityProps) => {
  const bioLines = wrapText(hero, innerWidth);

  return (
    <Panel title="IDENTITY" flexGrow={1}>
      <Box flexDirection="column" paddingTop={1}>
        <Text color={color.accent}>{callsign.join("\n")}</Text>
        <Box flexDirection="row" paddingTop={1}>
          <Text bold color={color.text}>
            {name.toUpperCase()}
          </Text>
        </Box>
        <Text color={color.dim}>{profile.role}</Text>
        <Box paddingTop={1} flexDirection="column">
          {bioLines.map((line) => (
            <Text key={line} color={color.faint}>
              {line}
            </Text>
          ))}
        </Box>
      </Box>
    </Panel>
  );
};

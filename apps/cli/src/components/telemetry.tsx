import { Box } from "ink";

import { Hedron } from "./hedron.tsx";
import { Panel } from "./panel.tsx";

interface TelemetryProps {
  innerWidth: number;
  globeHeight: number;
}

export const Telemetry = ({ innerWidth, globeHeight }: TelemetryProps) => (
  <Panel title="GYROSCOPE" bottomTitle="⟲ SPIN">
    <Box flexDirection="column" alignItems="center">
      <Hedron width={innerWidth} height={globeHeight} />
    </Box>
  </Panel>
);

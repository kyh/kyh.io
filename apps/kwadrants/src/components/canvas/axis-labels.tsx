import Konva from "konva";
import { Text } from "react-konva";

import type { LabelDefinition, LayoutConfig, MatrixBounds } from "#/lib/layouts/index.ts";
import type { LabelValues, ThemeType } from "#/lib/types.ts";

interface AxisLabelsProps {
  layout: LayoutConfig;
  labels: LabelValues;
  bounds: MatrixBounds;
  theme: ThemeType;
  onLabelClick: (key: string) => void;
}

const THEME_TEXT_COLORS = {
  dark: "#9ca3af",
  light: "#6b7280",
};

const TEXT = { fontFamily: "system-ui, sans-serif", fontSize: 14 };

/** How far along the text its `align` point lies. */
export const ALIGN_SHARE = { center: 0.5, left: 0, right: 1 };

const offsetOf = (text: string, { align = "left", fontStyle }: LabelDefinition["textProps"] = {}) =>
  ALIGN_SHARE[align] * new Konva.Text({ ...TEXT, fontStyle, text }).width();

export const AxisLabels = ({ layout, labels, bounds, theme, onLabelClick }: AxisLabelsProps) => {
  const fill = THEME_TEXT_COLORS[theme];

  return (
    <>
      {layout.labels.map((labelDef) => {
        const pos = labelDef.position(bounds);
        const text = labels[labelDef.key] ?? labelDef.defaultText;

        return (
          <Text
            key={labelDef.key}
            text={text}
            x={pos.x}
            y={pos.y}
            rotation={labelDef.rotation}
            fontStyle={labelDef.textProps?.fontStyle}
            offsetX={offsetOf(text, labelDef.textProps)}
            offsetY={labelDef.textProps?.offsetY}
            fill={fill}
            {...TEXT}
            onClick={() => {
              onLabelClick(labelDef.key);
            }}
            onTap={() => {
              onLabelClick(labelDef.key);
            }}
          />
        );
      })}
    </>
  );
};

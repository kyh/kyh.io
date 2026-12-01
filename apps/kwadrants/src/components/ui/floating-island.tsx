import type Konva from "konva";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  Download,
  Grid3X3,
  GripVertical,
  Image,
  Layout,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Sun,
  Tag,
} from "lucide-react";
import { animate, motion, useMotionValue } from "motion/react";

import type { GridType, LayoutType, QuadrantColors } from "#/lib/types.ts";
import { DEFAULT_TAG_COLOR, STORAGE_KEY, TAG_COLORS } from "#/lib/constants.ts";
import { useKwadrant } from "#/lib/kwadrant-context.tsx";
import { getAllLayouts } from "#/lib/layouts/index.ts";
import { cn } from "cn";

type IslandMode =
  | "idle"
  | "add-menu"
  | "adding-tag"
  | "adding-image"
  | "colors"
  | "confirm-reset"
  | "export"
  | "grid"
  | "layout";

type PanelPosition = "top-left" | "top-right" | "bottom-left" | "bottom-right";

interface PanelSize {
  width: number;
  height: number;
}

const PANEL_POSITION_KEY = "kwadrant-panel-position";
const MARGIN = 16;
const DEFAULT_PANEL_SIZE: PanelSize = { height: 200, width: 140 };

const PANEL_POSITIONS: readonly PanelPosition[] = [
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
];

const GRID_TYPES: readonly GridType[] = ["none", "squares", "dots"];
const GRID_LABELS: Record<GridType, string> = { dots: "Dots", none: "None", squares: "Squares" };

const QUADRANT_OPTIONS: readonly {
  key: keyof QuadrantColors;
  label: string;
}[] = [
  { key: "topLeft", label: "Top Left" },
  { key: "topRight", label: "Top Right" },
  { key: "bottomLeft", label: "Bottom Left" },
  { key: "bottomRight", label: "Bottom Right" },
];

const isPanelPosition = (value: string | null): value is PanelPosition =>
  value === "top-left" ||
  value === "top-right" ||
  value === "bottom-left" ||
  value === "bottom-right";

const isLayoutType = (value: string): value is LayoutType => value === "axis" || value === "edge";

const getClosestPosition = (px: number, py: number) => {
  const isLeft = px < window.innerWidth / 2;
  const isTop = py < window.innerHeight / 2;

  if (isTop && isLeft) {
    return "top-left" satisfies PanelPosition;
  }

  if (isTop) {
    return "top-right" satisfies PanelPosition;
  }

  if (isLeft) {
    return "bottom-left" satisfies PanelPosition;
  }

  return "bottom-right" satisfies PanelPosition;
};

const resetStoredState = () => {
  localStorage.removeItem(STORAGE_KEY);
  window.location.reload();
};

const BACK_TARGET: Record<IslandMode, IslandMode | null> = {
  "add-menu": "idle",
  "adding-image": "add-menu",
  "adding-tag": "add-menu",
  colors: "idle",
  "confirm-reset": "idle",
  export: "idle",
  grid: "idle",
  idle: null,
  layout: "idle",
};

const MenuButton = ({
  onClick,
  icon,
  label,
  isDark,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  isDark: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors",
      isDark ? "text-gray-300 hover:bg-gray-700" : "text-gray-700 hover:bg-gray-100",
    )}
  >
    {icon}
    {label}
  </button>
);

const SelectButton = ({
  selected,
  onClick,
  isDark,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  isDark: boolean;
  children: React.ReactNode;
}) => {
  const selectedClass = isDark ? "bg-white text-gray-900" : "bg-gray-900 text-white";
  const idleClass = isDark ? "text-gray-300 hover:bg-gray-700" : "text-gray-700 hover:bg-gray-100";

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors",
        selected ? selectedClass : idleClass,
      )}
    >
      {children}
    </button>
  );
};

interface FloatingIslandProps {
  stageRef: React.RefObject<Konva.Stage | null>;
  canvasSize: { width: number; height: number };
}

export const FloatingIsland = ({ stageRef, canvasSize }: FloatingIslandProps) => {
  const [mode, setMode] = useState<IslandMode>("idle");
  const [tagText, setTagText] = useState("");
  const [tagColor, setTagColor] = useState<string>(DEFAULT_TAG_COLOR);

  const [position, setPosition] = useState<PanelPosition>(() => {
    if (typeof window === "undefined") {
      return "bottom-left";
    }

    const storedPosition = localStorage.getItem(PANEL_POSITION_KEY);

    if (isPanelPosition(storedPosition)) {
      return storedPosition;
    }

    return "bottom-left";
  });

  const [isDragging, setIsDragging] = useState(false);
  const [hoveredPosition, setHoveredPosition] = useState<PanelPosition>("bottom-left");
  const [dragGhostSize, setDragGhostSize] = useState(DEFAULT_PANEL_SIZE);
  const panelSizeRef = useRef(DEFAULT_PANEL_SIZE);
  const islandRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const tagInputRef = useRef<HTMLInputElement>(null);

  const { addTag, addImage, state, setQuadrantColor, setGridType, setLayoutType, setTheme } =
    useKwadrant();

  const isDark = state.theme === "dark";

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const opacity = useMotionValue(0);

  const getSnapPosition = useCallback(
    (pos: PanelPosition, size: PanelSize) => ({
      x: pos.includes("left") ? MARGIN : window.innerWidth - MARGIN - size.width,
      y: pos.includes("top") ? MARGIN : window.innerHeight - MARGIN - size.height,
    }),
    [],
  );

  const updatePosition = useCallback(() => {
    if (!islandRef.current || isDragging) {
      return;
    }

    const rect = islandRef.current.getBoundingClientRect();
    panelSizeRef.current = { height: rect.height, width: rect.width };
    const pos = getSnapPosition(position, panelSizeRef.current);
    x.set(pos.x);
    y.set(pos.y);
    opacity.set(1);
  }, [getSnapPosition, isDragging, opacity, position, x, y]);

  useLayoutEffect(() => {
    let cleanup: (() => void) | undefined;

    const island = islandRef.current;

    if (island) {
      updatePosition();

      const observer = new ResizeObserver(updatePosition);

      observer.observe(island);

      window.addEventListener("resize", updatePosition);

      cleanup = () => {
        observer.disconnect();
        window.removeEventListener("resize", updatePosition);
      };
    }

    return cleanup;
  }, [updatePosition]);

  useEffect(() => {
    let cleanup: (() => void) | undefined;

    if (mode !== "idle") {
      const handleClickOutside = (e: MouseEvent) => {
        if (
          islandRef.current &&
          e.target instanceof Node &&
          !islandRef.current.contains(e.target)
        ) {
          setMode("idle");
        }
      };

      document.addEventListener("mousedown", handleClickOutside);

      cleanup = () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }

    return cleanup;
  }, [mode]);

  const handleDragStart = () => {
    setDragGhostSize(panelSizeRef.current);
    setIsDragging(true);
  };

  const handleDrag = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: { point: { x: number; y: number } },
  ) => {
    const newPos = getClosestPosition(info.point.x, info.point.y);

    if (newPos !== hoveredPosition) {
      setHoveredPosition(newPos);
    }
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: { point: { x: number; y: number } },
  ) => {
    const newPosition = getClosestPosition(info.point.x, info.point.y);
    const targetPos = getSnapPosition(newPosition, panelSizeRef.current);
    animate(x, targetPos.x, { damping: 30, stiffness: 400, type: "spring" });
    animate(y, targetPos.y, { damping: 30, stiffness: 400, type: "spring" });
    setPosition(newPosition);
    localStorage.setItem(PANEL_POSITION_KEY, newPosition);
    setIsDragging(false);
  };

  const centerX = canvasSize.width / 2;
  const centerY = canvasSize.height / 2;

  const handleAddTag = () => {
    if (!tagText.trim()) {
      return;
    }

    addTag({ color: tagColor, text: tagText.trim(), x: centerX, y: centerY });
    setTagText("");
    tagInputRef.current?.focus();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (file?.type.startsWith("image/") !== true) {
      return;
    }

    const reader = new FileReader();
    reader.addEventListener("load", () => {
      const src = reader.result;

      if (src === null || src instanceof ArrayBuffer) {
        return;
      }

      const img = new window.Image();
      img.addEventListener("load", () => {
        const maxSize = 150;
        const ratio = Math.min(maxSize / img.width, maxSize / img.height, 1);
        addImage({
          height: img.height * ratio,
          src,
          width: img.width * ratio,
          x: centerX,
          y: centerY,
        });
      });
      img.src = src;
    });
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleExport = (format: "png" | "jpeg") => {
    if (!stageRef.current) {
      return;
    }

    const dataURL = stageRef.current.toDataURL({
      mimeType: format === "jpeg" ? "image/jpeg" : "image/png",
      pixelRatio: 2,
      quality: 0.9,
    });

    const link = document.createElement("a");
    link.download = `kwadrant.${format}`;
    link.href = dataURL;
    link.click();
    setMode("idle");
  };

  const renderContent = () => {
    switch (mode) {
      case "add-menu": {
        return (
          <div className="flex flex-col gap-1">
            <MenuButton
              onClick={() => {
                setMode("adding-tag");
              }}
              icon={<Tag size={18} />}
              label="Tag"
              isDark={isDark}
            />
            <MenuButton
              onClick={() => {
                setMode("adding-image");
                setTimeout(() => fileInputRef.current?.click(), 0);
              }}
              icon={<Image size={18} />}
              label="Image"
              isDark={isDark}
            />
          </div>
        );
      }

      case "adding-tag": {
        return (
          <div className="flex flex-col gap-2">
            <input
              aria-label="Tag name"
              ref={tagInputRef}
              type="text"
              value={tagText}
              onChange={(e) => {
                setTagText(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleAddTag();
                }
              }}
              placeholder="Tag name..."
              autoFocus
              className={cn(
                "w-full rounded-md border px-2 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none",
                isDark
                  ? "border-gray-600 bg-gray-800 text-white placeholder-gray-400"
                  : "border-gray-200 bg-white text-gray-900",
              )}
            />
            <div className="flex flex-wrap gap-1">
              {TAG_COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => {
                    setTagColor(c);
                  }}
                  aria-label={`Use ${c} tag color`}
                  aria-pressed={tagColor === c}
                  className={cn(
                    "h-5 w-5 rounded-full transition-transform",
                    tagColor === c && "scale-110 ring-2 ring-gray-400 ring-offset-1",
                  )}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={handleAddTag}
              disabled={!tagText.trim()}
              className={cn(
                "w-full rounded-md px-3 py-1.5 text-sm transition-colors disabled:opacity-50",
                isDark
                  ? "bg-white text-gray-900 hover:bg-gray-100"
                  : "bg-gray-900 text-white hover:bg-gray-800",
              )}
            >
              Add Tag
            </button>
          </div>
        );
      }

      case "adding-image": {
        return (
          <div className="flex flex-col gap-2">
            <input
              aria-label="Upload image"
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "w-full rounded-md border border-dashed px-3 py-1.5 text-sm transition-colors",
                isDark
                  ? "border-gray-600 text-gray-300 hover:bg-gray-700"
                  : "border-gray-300 text-gray-700 hover:bg-gray-50",
              )}
            >
              Choose image...
            </button>
          </div>
        );
      }

      case "colors": {
        return (
          <div className="flex flex-col gap-2">
            {QUADRANT_OPTIONS.map(({ key, label }) => (
              <label key={key} className="flex items-center gap-2">
                <input
                  type="color"
                  value={state.quadrantColors[key]}
                  onChange={(e) => {
                    setQuadrantColor(key, e.target.value);
                  }}
                  className="h-6 w-6 cursor-pointer rounded border-0"
                />
                <span className={cn("text-xs", isDark ? "text-gray-400" : "text-gray-600")}>
                  {label}
                </span>
              </label>
            ))}
          </div>
        );
      }

      case "export": {
        return (
          <div className="flex flex-col gap-1">
            <MenuButton
              onClick={() => {
                handleExport("png");
              }}
              icon={<Download size={18} />}
              label="PNG"
              isDark={isDark}
            />
            <MenuButton
              onClick={() => {
                handleExport("jpeg");
              }}
              icon={<Download size={18} />}
              label="JPEG"
              isDark={isDark}
            />
          </div>
        );
      }

      case "grid": {
        return (
          <div className="flex flex-col gap-1">
            {GRID_TYPES.map((type) => (
              <SelectButton
                key={type}
                selected={state.gridType === type}
                onClick={() => {
                  setGridType(type);
                }}
                isDark={isDark}
              >
                {GRID_LABELS[type]}
              </SelectButton>
            ))}
          </div>
        );
      }

      case "layout": {
        return (
          <div className="flex flex-col gap-1">
            {getAllLayouts().map((layout) => {
              const layoutType = layout.id;

              if (!isLayoutType(layoutType)) {
                return null;
              }

              return (
                <SelectButton
                  key={layoutType}
                  selected={state.layoutType === layoutType}
                  onClick={() => {
                    setLayoutType(layoutType);
                  }}
                  isDark={isDark}
                >
                  {layout.displayName}
                </SelectButton>
              );
            })}
          </div>
        );
      }

      case "confirm-reset": {
        return (
          <div className="flex flex-col gap-2">
            <p className={cn("px-1 text-xs", isDark ? "text-gray-400" : "text-gray-600")}>
              Reset all? This cannot be undone.
            </p>
            <button
              type="button"
              onClick={resetStoredState}
              className="w-full rounded-md bg-red-600 px-3 py-1.5 text-sm text-white transition-colors hover:bg-red-700"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("idle");
              }}
              className={cn(
                "w-full rounded-md border px-3 py-1.5 text-sm transition-colors",
                isDark
                  ? "border-gray-600 text-gray-300 hover:bg-gray-700"
                  : "border-gray-300 text-gray-700 hover:bg-gray-50",
              )}
            >
              Cancel
            </button>
          </div>
        );
      }

      case "idle": {
        return (
          <div className="flex flex-col gap-1">
            <MenuButton
              onClick={() => {
                setMode("add-menu");
              }}
              icon={<Plus size={18} />}
              label="Add"
              isDark={isDark}
            />
            <MenuButton
              onClick={() => {
                setMode("colors");
              }}
              icon={<Palette size={18} />}
              label="Colors"
              isDark={isDark}
            />
            <MenuButton
              onClick={() => {
                setMode("grid");
              }}
              icon={<Grid3X3 size={18} />}
              label="Grid"
              isDark={isDark}
            />
            <MenuButton
              onClick={() => {
                setMode("layout");
              }}
              icon={<Layout size={18} />}
              label="Layout"
              isDark={isDark}
            />
            <MenuButton
              onClick={() => {
                setMode("export");
              }}
              icon={<Download size={18} />}
              label="Export"
              isDark={isDark}
            />
            <MenuButton
              onClick={() => {
                setMode("confirm-reset");
              }}
              icon={<RotateCcw size={18} />}
              label="Reset"
              isDark={isDark}
            />
          </div>
        );
      }

      default: {
        return mode satisfies never;
      }
    }
  };

  const backTarget = BACK_TARGET[mode];

  return (
    <>
      {isDragging &&
        PANEL_POSITIONS.map((pos) => {
          const snapPos = getSnapPosition(pos, dragGhostSize);
          const isHovered = hoveredPosition === pos;

          return (
            <motion.div
              key={pos}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{
                opacity: isHovered ? 0.5 : 0.15,
                scale: isHovered ? 1 : 0.95,
              }}
              transition={{ duration: 0.15 }}
              className="pointer-events-none fixed z-40 rounded-xl border-2 border-dashed border-gray-400 bg-gray-300"
              style={{
                height: dragGhostSize.height,
                left: snapPos.x,
                top: snapPos.y,
                width: dragGhostSize.width,
              }}
            />
          );
        })}

      <motion.div
        ref={islandRef}
        drag
        dragMomentum={false}
        onDragStart={handleDragStart}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        style={{ opacity, x, y }}
        whileDrag={{
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.3)",
          scale: 1.03,
        }}
        className={cn(
          "fixed top-0 left-0 z-50 min-w-[140px] cursor-grab rounded-xl border p-2 shadow-lg active:cursor-grabbing",
          isDark ? "border-gray-700 bg-gray-800" : "border-gray-200 bg-white",
        )}
      >
        <div
          className={cn(
            "mb-1 flex items-center justify-between py-1",
            isDark ? "text-gray-500" : "text-gray-400",
          )}
        >
          <div className="flex items-center gap-1">
            <GripVertical size={16} />
            {backTarget && (
              <button
                type="button"
                onClick={() => {
                  setMode(backTarget);
                }}
                aria-label="Back"
                className={cn(
                  "rounded p-1 transition-colors",
                  isDark ? "hover:bg-gray-700" : "hover:bg-gray-100",
                )}
              >
                <ChevronLeft size={16} />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setTheme(isDark ? "light" : "dark");
            }}
            aria-label={isDark ? "Use light theme" : "Use dark theme"}
            className={cn(
              "rounded p-1 transition-colors",
              isDark ? "hover:bg-gray-700" : "hover:bg-gray-100",
            )}
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
        {renderContent()}
      </motion.div>
    </>
  );
};

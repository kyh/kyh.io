const SHARPEST = 2;
const MOST_PIXELS = 4_000_000;

/** A canvas kept to its size on the page, drawn on in the page's own pixels. */
export const createSurface = (canvas: HTMLCanvasElement, view: Window = window) => {
  const context = canvas.getContext("2d");
  let ratio = 0;
  let blank = true;

  const size = { height: 0, width: 0 };

  const fit = () => {
    const { clientHeight: height, clientWidth: width } = canvas;

    const next = Math.min(
      view.devicePixelRatio || 1,
      SHARPEST,
      Math.sqrt(MOST_PIXELS / Math.max(1, width * height)),
    );

    if (width !== size.width || height !== size.height || next !== ratio) {
      size.width = width;
      size.height = height;
      ratio = next;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      blank = true;
    }

    return size;
  };

  const wipe = () => {
    if (context && !blank) {
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, size.width, size.height);
      blank = true;
    }
  };

  const draw = (
    paint: (context: CanvasRenderingContext2D) => void,
    { left = 0, top = 0, zoom = 1 } = {},
  ) => {
    if (context) {
      context.setTransform(ratio * zoom, 0, 0, ratio * zoom, left * ratio, top * ratio);
      paint(context);
      blank = false;
    }
  };

  return { draw, fit, size, wipe };
};

export type Surface = ReturnType<typeof createSurface>;

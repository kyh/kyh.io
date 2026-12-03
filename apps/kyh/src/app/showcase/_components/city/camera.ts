import { OrthographicCamera, Plane, Raycaster, Vector2, Vector3 } from "three";

import type { Placed } from "./draw-landmarks.ts";
import type { Vec3 } from "./sketch.ts";
import { withinReach } from "./plan.ts";
import { viewAt } from "./sketch.ts";
import { approach, clamp } from "./ease.ts";

/** CSS pixels per world unit at zoom 1: a cell's diamond is 64px wide. */
export const PIXELS_PER_UNIT = 64 / Math.SQRT2;
const CAMERA_DISTANCE = 300;
const MAX_ZOOM = 3.2;
const FORESHORTEN = Math.sin(Math.PI / 6);
const KEY_PAN_SPEED = 700;

const screenAxes = (view: Vec3) => {
  const flat = Math.hypot(view[0], view[2]);

  return {
    right: { x: view[2] / flat, z: -view[0] / flat },
    up: { x: -view[0] / flat, z: -view[2] / flat },
  };
};

/** Where to look to frame a building from a view: lifted for its height. */
export const framing = ({ bounds }: Placed, view: Vec3) => {
  const lift = (bounds.h * Math.cos(Math.PI / 6)) / 2 / FORESHORTEN / 2;
  const { up } = screenAxes(view);

  return {
    x: bounds.x + bounds.w / 2 + up.x * lift,
    z: bounds.z + bounds.d / 2 + up.z * lift,
  };
};

export const createCamera = (canvas: HTMLCanvasElement, onZoom: (zoom: number) => void) => {
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, CAMERA_DISTANCE * 2);
  const size = { height: 1, width: 1 };
  const view = { x: 36, z: 37, zoom: 1 };
  let angle = 0;
  let goal: { x: number; z: number; zoom: number } | null = null;

  const fitZoom = () =>
    Math.min(size.width / (84 * PIXELS_PER_UNIT), size.height / (34 * PIXELS_PER_UNIT));

  const minZoom = () => Math.max(0.2, fitZoom() * 0.9);

  const place = () => {
    view.zoom = clamp(view.zoom, minZoom(), MAX_ZOOM);
    const [x, z] = withinReach(view.x, view.z, 4);

    view.x = x;
    view.z = z;
    const unit = PIXELS_PER_UNIT * view.zoom;
    camera.left = -size.width / 2 / unit;
    camera.right = size.width / 2 / unit;
    camera.top = size.height / 2 / unit;
    camera.bottom = -size.height / 2 / unit;
    const toward = viewAt(angle);
    camera.position.set(
      view.x + toward[0] * CAMERA_DISTANCE,
      toward[1] * CAMERA_DISTANCE,
      view.z + toward[2] * CAMERA_DISTANCE,
    );
    camera.lookAt(view.x, 0, view.z);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    onZoom(view.zoom);
  };

  const raycaster = new Raycaster();
  const groundPlane = new Plane(new Vector3(0, 1, 0), 0);

  const rayAt = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    raycaster.setFromCamera(
      new Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((clientY - rect.top) / rect.height) * 2,
      ),
      camera,
    );

    return raycaster.ray;
  };

  const groundAt = (clientX: number, clientY: number) =>
    rayAt(clientX, clientY).intersectPlane(groundPlane, new Vector3()) ??
    new Vector3(view.x, 0, view.z);

  const panBy = (dx: number, dy: number) => {
    const unit = PIXELS_PER_UNIT * view.zoom;
    const { right, up } = screenAxes(viewAt(angle));
    view.x -= (right.x * dx - (up.x * dy) / FORESHORTEN) / unit;
    view.z -= (right.z * dx - (up.z * dy) / FORESHORTEN) / unit;
    place();
  };

  const panKeys = new Map<string, { dx: number; dy: number }>();
  const keyPan = { x: 0, y: 0 };

  const projected = new Vector3();

  const toScreen = (x: number, y: number, z: number) => {
    projected.set(x, y, z).project(camera);

    return {
      x: ((projected.x + 1) / 2) * size.width,
      y: ((1 - projected.y) / 2) * size.height,
    };
  };

  const zoomAt = (factor: number, clientX: number, clientY: number) => {
    const before = groundAt(clientX, clientY);
    view.zoom = clamp(view.zoom * factor, minZoom(), MAX_ZOOM);
    place();
    const after = groundAt(clientX, clientY);
    view.x += before.x - after.x;
    view.z += before.z - after.z;
    place();
  };

  const glide = (dt: number) => {
    if (!goal) {
      return;
    }

    const k = approach(dt, 4);
    view.x += (goal.x - view.x) * k;
    view.z += (goal.z - view.z) * k;
    view.zoom += (goal.zoom - view.zoom) * k;

    if (
      Math.hypot(goal.x - view.x, goal.z - view.z) < 0.01 &&
      Math.abs(goal.zoom - view.zoom) < 0.002
    ) {
      goal = null;
    }

    place();
  };

  const steer = (dt: number) => {
    let dx = 0;
    let dy = 0;

    for (const pan of panKeys.values()) {
      dx += pan.dx;
      dy += pan.dy;
    }

    const length = Math.hypot(dx, dy);
    const speed = length > 0 ? KEY_PAN_SPEED / length : 0;
    const k = approach(dt, panKeys.size > 0 ? 10 : 7);
    keyPan.x += (dx * speed - keyPan.x) * k;
    keyPan.y += (dy * speed - keyPan.y) * k;

    if (Math.hypot(keyPan.x, keyPan.y) < 4) {
      keyPan.x = 0;
      keyPan.y = 0;

      return false;
    }

    panBy(keyPan.x * dt, keyPan.y * dt);

    return true;
  };

  return {
    get angle() {
      return angle;
    },
    set angle(next: number) {
      angle = next;
    },
    camera,
    fitZoom,
    glide,
    glideTo: (next: { x: number; z: number; zoom: number } | null) => {
      goal = next;
    },
    groundAt,
    holdKey: (key: string, pan: { dx: number; dy: number }) => {
      panKeys.set(key, pan);
    },
    introZoom: () => Math.max(minZoom(), fitZoom() * 1.8),
    minZoom,
    panBy,
    place,
    rayAt,
    releaseKey: (key: string) => {
      panKeys.delete(key);
    },
    releaseKeys: () => {
      panKeys.clear();
    },
    resize: (width: number, height: number) => {
      size.width = width;
      size.height = height;
      place();
    },
    size,
    steer,
    toScreen,
    tourZoom: () => clamp(Math.min(size.width, size.height * 1.6) / 1100, 0.7, 1.25),
    view,
    zoomAt,
  };
};

export type CityCamera = ReturnType<typeof createCamera>;

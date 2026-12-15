import { runApp } from "tui";

import { createApp } from "./app.ts";

const app = runApp({
  ...createApp({
    quit: () => {
      app.exit();
    },
  }),
  fps: 15,
});

import { render } from "ink";

import { App } from "./app.tsx";

const app = render(<App />, { alternateScreen: true, incrementalRendering: true });

await app.waitUntilExit();

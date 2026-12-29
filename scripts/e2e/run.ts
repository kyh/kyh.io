import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs, stripVTControlCharacters } from "node:util";
import { chromium } from "playwright";
import type { Browser, Page } from "playwright";

import { chromiumPath, e2eUrls } from "../env.ts";
import { APPS, FLOWS } from "./flows.ts";
import type { AppName, Flow, FlowName } from "./flows.ts";

const EVIDENCE_DIR = path.resolve(import.meta.dirname, "../../.evidence");

const URLS = e2eUrls();

const VIEWPORT = { height: 900, width: 1280 };

const ACTION_WITHIN_MS = 15_000;

const COMPILED_WITHIN_MS = 60_000;

const SOFTWARE_WEBGL = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
const ROOMY_SCREEN = "--screen-info={0,0 1920x1200}";
const LAUNCH_ARGS = [...SOFTWARE_WEBGL, ROOMY_SCREEN];

const USAGE = `pnpm e2e --list          the feature map: every flow, its app, route and files
pnpm e2e <flow> [flow...]  drive those flows; an app's name drives all of its flows
pnpm e2e --all             drive every flow

Evidence lands in .evidence/<flow>/: before.png, after.png, a11y.txt, result.json.
Start each flow's app first (--list says how). On another port, set E2E_<APP>_URL.`;

const isFlowName = (name: string): name is FlowName => Object.hasOwn(FLOWS, name);

const isAppName = (name: string): name is AppName => Object.hasOwn(APPS, name);

const flowNames = Object.keys(FLOWS).filter(isFlowName);

const namedBy = (name: string) => {
  if (isAppName(name)) {
    return flowNames.filter((flow) => FLOWS[flow].app === name);
  }

  return isFlowName(name) ? [name] : [];
};

const urlVariable = (app: AppName) => `E2E_${app.toUpperCase()}_URL`;

const printMap = () => {
  const rows = flowNames.map((name) => {
    const { app, files, route, summary }: Flow = FLOWS[name];

    return [
      `${name} — ${summary}`,
      `  app:   ${app}, started with ${APPS[app].start} (${urlVariable(app)}, now ${URLS[app]})`,
      `  route: ${route}`,
      ...files.map((file) => `  file:  ${file}`),
    ].join("\n");
  });

  process.stdout.write(`${rows.join("\n\n")}\n`);
};

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

const isLocal = (url: URL) => LOOPBACK.has(url.hostname);

const localOrigin = (app: AppName) => {
  const url = new URL(URLS[app]);

  if (!isLocal(url)) {
    throw new Error(`${urlVariable(app)} is ${url.origin}: e2e drives only an app on this machine`);
  }

  return url.origin;
};

const launch = async () => {
  const executablePath = chromiumPath();

  try {
    return await chromium.launch(
      executablePath === undefined
        ? { args: LAUNCH_ARGS, channel: "chromium" }
        : { args: LAUNCH_ARGS, executablePath },
    );
  } catch (error) {
    const reason = error instanceof Error ? error.message.split("\n")[0] : String(error);

    throw new Error(
      `could not launch Chromium (${reason}). ` +
        "Run `pnpm exec playwright install chromium`, or point E2E_CHROMIUM at a Chromium binary.",
      { cause: error },
    );
  }
};

interface Watched {
  readonly blocked: Set<string>;
  readonly consoleErrors: string[];
}

const openPage = async (
  browser: Browser,
  { windowed = false }: Flow,
  { blocked, consoleErrors }: Watched,
) => {
  const context = await browser.newContext({
    serviceWorkers: "block",
    viewport: windowed ? null : VIEWPORT,
  });

  context.setDefaultTimeout(ACTION_WITHIN_MS);
  context.setDefaultNavigationTimeout(COMPILED_WITHIN_MS);

  await context.route(
    (url) => !isLocal(url),
    async (route) => {
      blocked.add(new URL(route.request().url()).origin);
      await route.abort("blockedbyclient");
    },
  );
  await context.routeWebSocket(
    (url) => !isLocal(url),
    (socket) => {
      blocked.add(new URL(socket.url()).origin);
    },
  );

  const page = await context.newPage();

  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("ERR_BLOCKED_BY_CLIENT")) {
      consoleErrors.push(`${message.text()} (${message.location().url})`);
    }
  });
  page.on("pageerror", (error) => consoleErrors.push(error.message));

  return page;
};

const CONTROLS_HYDRATED = `(() =>
  [...document.querySelectorAll("button, input")].every((control) =>
    Object.keys(control).some((key) => key.startsWith("__reactProps$"))))()`;

const visit = async (page: Page, app: AppName, baseUrl: string, route: string) => {
  const { start, title } = APPS[app];

  try {
    await page.goto(`${baseUrl}${route}`);
    await page.waitForFunction(CONTROLS_HYDRATED, undefined, { timeout: COMPILED_WITHIN_MS });
  } catch (error) {
    const reason = error instanceof Error ? error.message.split("\n")[0] : String(error);

    throw new Error(
      `${app} did not load at ${baseUrl}: start it with \`${start}\`, or set ${urlVariable(app)} ` +
        `(${reason})`,
      { cause: error },
    );
  }

  const answered = await page.title();

  if (!answered.includes(title)) {
    throw new Error(
      `${baseUrl} answered as "${answered}", not ${app}: set ${urlVariable(app)} to the port its dev log names`,
    );
  }
};

const capture = async (page: Page, dir: string) => {
  try {
    await page.screenshot({ caret: "initial", path: path.join(dir, "after.png") });
    await writeFile(path.join(dir, "a11y.txt"), await page.locator("body").ariaSnapshot());

    return null;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);

    return `could not capture the page: ${stripVTControlCharacters(reason)}`;
  }
};

const settle = async (run: () => Promise<readonly string[]>) => {
  try {
    return { error: null, seen: await run() };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);

    return { error: stripVTControlCharacters(reason), seen: [] };
  }
};

const drive = async (page: Page, flow: Flow, dir: string) => {
  const baseUrl = localOrigin(flow.app);

  const outcome = await settle(async () => {
    await visit(page, flow.app, baseUrl, flow.route);
    await page.screenshot({ caret: "initial", path: path.join(dir, "before.png") });

    return await flow.run({ baseUrl, page, stamp: Date.now().toString(36) });
  });

  const captureError = await capture(page, dir);

  return { error: outcome.error ?? captureError, seen: outcome.seen };
};

const runOne = async (browser: Browser, name: FlowName) => {
  const flow: Flow = FLOWS[name];
  const dir = path.join(EVIDENCE_DIR, name);
  const watched = { blocked: new Set<string>(), consoleErrors: [] } satisfies Watched;
  const startedAt = performance.now();

  await rm(dir, { force: true, recursive: true });
  await mkdir(dir, { recursive: true });

  const page = await openPage(browser, flow, watched);

  try {
    const { error, seen } = await drive(page, flow, dir);

    const result = {
      app: flow.app,
      blocked: [...watched.blocked],
      consoleErrors: watched.consoleErrors,
      durationMs: Math.round(performance.now() - startedAt),
      error,
      flow: name,
      passed: error === null,
      seen,
      url: page.url(),
    };

    await writeFile(path.join(dir, "result.json"), `${JSON.stringify(result, null, 2)}\n`);

    return result;
  } finally {
    await page.context().close();
  }
};

const runAll: (
  browser: Browser,
  names: readonly FlowName[],
  passed?: boolean,
) => Promise<boolean> = async (browser, names, passed = true) => {
  const [name, ...rest] = names;

  if (name === undefined) {
    return passed;
  }

  const result = await runOne(browser, name);
  const mark = result.passed ? "✓" : "✗";

  process.stdout.write(`${mark} ${name} (${result.durationMs} ms) → .evidence/${name}/\n`);

  if (result.error !== null) {
    process.stdout.write(`  ${result.error.split("\n")[0]}\n`);
  }

  if (result.consoleErrors.length > 0) {
    process.stdout.write(`  console errors: ${result.consoleErrors.length} (see result.json)\n`);
  }

  return await runAll(browser, rest, passed && result.passed);
};

const main = async () => {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { all: { type: "boolean" }, help: { type: "boolean" }, list: { type: "boolean" } },
  });

  if (values.list === true) {
    printMap();

    return 0;
  }

  const unknown = positionals.filter((name) => namedBy(name).length === 0);
  const names = values.all === true ? flowNames : [...new Set(positionals.flatMap(namedBy))];

  if (values.help === true || unknown.length > 0 || names.length === 0) {
    const problem = unknown.length > 0 ? `unknown flow: ${unknown.join(", ")}\n\n` : "";

    process.stderr.write(`${problem}${USAGE}\n`);

    return values.help === true ? 0 : 2;
  }

  const browser = await launch();

  try {
    return (await runAll(browser, names)) ? 0 : 1;
  } finally {
    await browser.close();
  }
};

process.exitCode = await main();

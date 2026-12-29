import type { Page } from "playwright";

interface Drawn {
  text: () => string;
}

declare global {
  interface Window {
    Konva: { stages: { find: (selector: "Text") => Drawn[] }[] };
  }
}

interface App {
  readonly start: string;
  readonly title: string;
}

/** Every app with a flow. Each runs with no `.env`, database or hosted service. */
export const APPS = {
  boobounty: { start: "pnpm dev:boobounty", title: "BooBounty" },
  kwadrants: { start: "pnpm dev:kwadrants", title: "Kwadrants" },
  kyh: { start: "pnpm dev:kyh", title: "Kaiyu Hsu" },
} satisfies Record<string, App>;

export type AppName = keyof typeof APPS;

interface FlowContext {
  readonly page: Page;
  readonly baseUrl: string;
  readonly stamp: string;
}

/** One feature an agent can reach directly, and the words on screen that show it worked. */
export interface Flow {
  readonly app: AppName;
  readonly summary: string;
  readonly route: string;
  readonly files: readonly string[];
  /** Drive it in real windows, which say where they are on screen, and not at the usual viewport. */
  readonly windowed?: boolean;
  readonly run: (context: FlowContext) => Promise<readonly string[]>;
}

const TOWN_WITHIN_MS = 120_000;

const BURNT_OUT_WITHIN_MS = 120_000;

const see = async (page: Page, text: string) => {
  await page.getByText(text).first().waitFor();

  return text;
};

const openThemes = async (page: Page) => {
  await page.getByRole("button", { name: /^(?:Switch|Back) to /u }).press("ArrowUp");
};

interface At {
  x: number;
  y: number;
}

const DRAG_STEPS = 24;

const nextFrame = async (page: Page) => {
  await page.evaluate(async () => {
    const { promise, resolve } = Promise.withResolvers<number>();
    requestAnimationFrame(resolve);
    await promise;
  });
};

const moveAlong: (page: Page, from: At, to: At, step?: number) => Promise<void> = async (
  page,
  from,
  to,
  step = 1,
) => {
  if (step <= DRAG_STEPS) {
    const t = step / DRAG_STEPS;
    await page.mouse.move(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
    await nextFrame(page);
    await moveAlong(page, from, to, step + 1);
  }
};

const centerOf = async (page: Page, selector: string) => {
  const box = await page.locator(selector).first().boundingBox();

  if (!box) {
    throw new Error(`${selector} isn't on screen`);
  }

  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const STILL_FRAMES = 12;

const STILL_WITHIN_PX = 0.5;

const untilStill: (
  page: Page,
  selector: string,
  last: At,
  still?: number,
) => Promise<void> = async (page, selector, last, still = 0) => {
  if (still < STILL_FRAMES) {
    await nextFrame(page);
    const at = await centerOf(page, selector);
    const moved = Math.hypot(at.x - last.x, at.y - last.y);
    await untilStill(page, selector, at, moved < STILL_WITHIN_PX ? still + 1 : 0);
  }
};

const atRest = async (page: Page, selector: string) => {
  await untilStill(page, selector, await centerOf(page, selector));
};

const pull = async (page: Page, bulb: string, to: (from: At) => At) => {
  const from = await centerOf(page, bulb);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await moveAlong(page, from, to(from));
  await page.mouse.up();
};

const looseHooks = async (page: Page) => await page.locator("[data-hook][data-loose]").count();

const WORDS_PLAYED_BY_NOW = 20;

const backToFirstWord: (page: Page, left?: number) => Promise<void> = async (
  page,
  left = WORDS_PLAYED_BY_NOW,
) => {
  if (left > 0) {
    await page.keyboard.press("ArrowLeft");
    await backToFirstWord(page, left - 1);
  }
};

const drawnOnCanvas = async (page: Page, text: string) => {
  await page.waitForFunction(
    (wanted) =>
      window.Konva.stages.some((stage) =>
        stage.find("Text").some((drawn) => drawn.text() === wanted),
      ),
    text,
  );

  return text;
};

const savedInBrowser = async (page: Page, text: string) => {
  await page.waitForFunction(
    (wanted) => localStorage.getItem("kwadrants-state")?.includes(wanted),
    text,
  );
};

/** Every flow `pnpm e2e` can drive, by name. `pnpm e2e --list` prints this map. */
export const FLOWS = {
  "boobounty-cards": {
    app: "boobounty",
    files: ["apps/boobounty/src/components/standfirst.tsx"],
    route: "/",
    run: async ({ page }) => {
      await page.getByRole("button", { name: "Taiwanese 7s" }).hover();
      const first = await see(page, "thinks it’s cute when a man knows his own p(doom).");
      await page.getByRole("button", { name: "Next agent" }).click();
      const second = await see(page, "loves long walks and longer context windows.");

      await page.getByRole("button", { name: "r/agi" }).hover();
      await page.getByRole("button", { name: "Flip card: p(doom)" }).click();
      await page.getByRole("button", { name: "Flip card: p(doom)", pressed: true }).waitFor();

      return [first, second, await see(page, "Whatever number they give, look worried")];
    },
    summary: "Page through the agents and flip a flashcard from the description's hover cards",
  },
  "kwadrants-tag": {
    app: "kwadrants",
    files: [
      "apps/kwadrants/src/components/ui/floating-island.tsx",
      "apps/kwadrants/src/components/canvas/tag.tsx",
      "apps/kwadrants/src/lib/kwadrant-context.tsx",
    ],
    route: "/",
    run: async ({ page, stamp }) => {
      const tag = `Proved ${stamp}`;

      await page.getByRole("button", { exact: true, name: "Add" }).click();
      await page.getByRole("button", { exact: true, name: "Tag" }).click();
      await page.getByRole("textbox", { name: "Tag name" }).fill(tag);
      await page.getByRole("button", { name: "Add Tag" }).click();
      const drawn = await drawnOnCanvas(page, tag);
      await savedInBrowser(page, tag);
      await page.reload();

      return [
        `drawn on the canvas: ${drawn}`,
        `drawn again after a reload: ${await drawnOnCanvas(page, tag)}`,
      ];
    },
    summary: "Add a tag to the matrix and find it still there after a reload",
  },
  "kyh-not-found": {
    app: "kyh",
    files: ["apps/kyh/src/app/[...path]/route.ts", "apps/kyh/src/lib/not-found-html.ts"],
    route: "/no-such-page",
    run: async ({ baseUrl, page }) => {
      const lost = await see(page, "404 — Not found");
      const named = await see(page, "/no-such-page");
      await page.getByRole("link", { exact: true, name: "About" }).click();
      await page.waitForURL(`${baseUrl}/about`);
      await page.getByRole("heading", { exact: true, level: 1, name: "About Kaiyu Hsu" }).waitFor();

      return [
        lost,
        named,
        "About Kaiyu Hsu",
        await see(page, "I enjoy creating things for the internet"),
      ];
    },
    summary: "Land on a URL that does not exist and follow its links back into the site",
  },
  "kyh-showcase": {
    app: "kyh",
    files: [
      "apps/kyh/src/app/showcase/_components/city-showcase.tsx",
      "apps/kyh/src/app/showcase/_components/city-pins.tsx",
      "apps/kyh/src/app/showcase/_components/city/engine.ts",
    ],
    route: "/showcase",
    run: async ({ page }) => {
      await page
        .getByRole("button", { name: "Turn the town" })
        .waitFor({ timeout: TOWN_WITHIN_MS });
      await page.keyboard.press("Tab");
      await page.getByRole("link", { name: /^Vibedgames, /u }).focus();
      const card = page.locator(".city-pin[data-lit='true'][data-hidden='false']");
      await card.getByText("A game studio for your agent").waitFor({ timeout: TOWN_WITHIN_MS });

      return [await see(page, "vibedgames.com"), await see(page, "A game studio for your agent")];
    },
    summary: "Raise the three.js town and open a project's card from its pin",
  },
  "kyh-speed-read": {
    app: "kyh",
    files: [
      "apps/kyh/src/app/(home)/_components/view-as-menu.tsx",
      "apps/kyh/src/app/rsvp/_components/rsvp-reader.tsx",
    ],
    route: "/",
    run: async ({ baseUrl, page }) => {
      await page.getByRole("link", { exact: true, name: "Speed read" }).first().click();
      await page.waitForURL(`${baseUrl}/rsvp`);
      await page.getByRole("button", { name: "Pause" }).click();
      await page.getByRole("button", { name: "Play" }).waitFor();
      await backToFirstWord(page);

      const first = await see(page, "Hello,");
      await page.keyboard.press("ArrowRight");
      const second = await see(page, "I'm");
      await page.keyboard.press("ArrowRight");

      return [first, second, await see(page, "Kaiyu")];
    },
    summary: "Open the bio in the speed reader, pause it and step through it a word at a time",
  },
  "kyh-themes": {
    app: "kyh",
    files: [
      "apps/kyh/src/components/dock.tsx",
      "apps/kyh/src/components/theme-bloom.tsx",
      "apps/kyh/src/themes/store.ts",
    ],
    route: "/",
    run: async ({ page }) => {
      await openThemes(page);
      await page.getByRole("menuitemradio", { name: "Halloween" }).press("Enter");
      await page.locator("html[data-tint='halloween']").waitFor();
      await openThemes(page);

      const picked = page.getByRole("menuitemradio", { checked: true, name: "Halloween" });
      await picked.waitFor();

      return [
        "html[data-tint=halloween]",
        `checked in the menu: ${await picked.getAttribute("aria-label")}`,
      ];
    },
    summary: "Pick Halloween from the dock's themes menu and see the site wear it",
  },
  "kyh-fireworks": {
    app: "kyh",
    files: [
      "apps/kyh/src/themes/sky.tsx",
      "apps/kyh/src/themes/fireworks/stage.ts",
      "apps/kyh/src/themes/fireworks/match-window.ts",
      "apps/kyh/src/app/match/route.ts",
    ],
    route: "/",
    run: async ({ page }) => {
      await openThemes(page);
      await page.getByRole("menuitemradio", { name: "Lunar New Year" }).press("Enter");
      const matchbox = page.getByRole("button", { name: "Light the fireworks again" });
      await matchbox.waitFor({ timeout: BURNT_OUT_WITHIN_MS });

      const opening = page.waitForEvent("popup");
      await matchbox.click();
      const other = await opening;
      const strike = other.getByRole("button", { name: /^Strike a match/u });
      await other.waitForFunction(
        ({ bottom, right }) => screenX === right && screenY + outerHeight === bottom,
        await page.evaluate(() => ({
          bottom: screenY + outerHeight,
          right: screenX + outerWidth,
        })),
      );
      await other.waitForFunction(() => document.title === "Take a match.");
      await matchbox.waitFor({ state: "detached" });

      const docked = await other.evaluate(() => ({ x: screenX, y: screenY }));
      await other.waitForFunction(({ x, y }) => {
        moveTo(x - 300, y - 200);

        return document.title === "A little closer…";
      }, docked);
      await strike.press("Enter");
      await other.evaluate(({ x, y }) => {
        moveTo(x + 20, y - 20);
      }, docked);
      await other.waitForFunction(() => document.title === "Take a match.");
      await strike.hover();
      await other.mouse.down();
      const foot = await other.evaluate(() => innerHeight);
      await other.mouse.move(80, foot - 16, { steps: 20 });
      await other.waitForFunction(() => document.title === "Stand back.");
      await other.mouse.up();
      await other.waitForFunction(() => document.title === "Happy new year.", undefined, {
        timeout: BURNT_OUT_WITHIN_MS,
      });
      await other.close();
      await matchbox.waitFor();

      return [
        "Take a match.",
        "A little closer… (apart: the match won't strike)",
        "Stand back.",
        "Happy new year.",
        "matchbox back once it's closed",
      ];
    },
    summary:
      "Let the fireworks burn out, then light them again from the other window, once it lines up",
    windowed: true,
  },
  "kyh-lights": {
    app: "kyh",
    files: [
      "apps/kyh/src/themes/garland.tsx",
      "apps/kyh/src/themes/garland-pull.ts",
      "apps/kyh/src/themes/strand.ts",
    ],
    route: "/",
    run: async ({ page }) => {
      await openThemes(page);
      await page.getByRole("menuitemradio", { name: "Christmas" }).press("Enter");
      await page.locator("[data-garland='lights']").waitFor();

      const bulb = "[data-grab-bulb='9']";
      await page.locator(bulb).hover();
      await atRest(page, bulb);
      await pull(page, bulb, ({ x, y }) => ({ x, y: y + 160 }));
      await page.locator("[data-hook][data-loose]").first().waitFor();
      await atRest(page, bulb);
      const pulledOff = await looseHooks(page);

      const hook = await centerOf(page, "[data-hook][data-loose]");
      await pull(page, bulb, () => ({ x: hook.x, y: hook.y + 4 }));
      await atRest(page, bulb);
      const afterRehook = await looseHooks(page);

      if (afterRehook !== pulledOff - 1) {
        throw new Error(`${pulledOff} hooks loose, then ${afterRehook} after putting one back`);
      }

      return [`hooks pulled off: ${pulledOff}`, `back on one, still off: ${afterRehook}`];
    },
    summary:
      "Pull a bulb down to unhook the Christmas lights, then carry the wire back onto a hook",
  },
} satisfies Record<string, Flow>;

export type FlowName = keyof typeof FLOWS;

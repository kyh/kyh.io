import type { Kind } from "./commands.ts";
import { stateOf } from "./evidence.ts";
import type { Ledger, State } from "./evidence.ts";

export interface Package {
  dir: string;
  name: string;
  scripts: readonly string[];
}

export interface Need {
  kind: Kind;
  pkg: Package;
  command: string;
}

export type Mark = State | "waived";

export interface Check {
  kind: Kind;
  mark: Mark;
  hint: string;
}

const INERT = /\.(?:md|mdx|txt|png|jpe?g|gif|svg|webp|ico)$|(?:^|\/)(?:LICENSE|\.gitignore)$/iu;
const TEST_FILE = /\.(?:spec|test)\.[cm]?[jt]sx?$|(?:^|\/)(?:__tests__|tests?|e2e)\//u;
const STATIC_SCRIPTS = ["typecheck", "check", "lint", "tsc"];
const RUN_SCRIPTS = ["dev", "start", "session", "preview"];
const ORDER: readonly Kind[] = ["static", "test", "build", "e2e"];

export const managerOf = (json: string) =>
  /"packageManager"\s*:\s*"(?<name>pnpm|yarn|bun|npm)@/u.exec(json)?.groups?.name ?? "npm";

const run = (manager: string, pkg: Package, script: string) => {
  if (manager === "pnpm") {
    return `pnpm -F ${pkg.name} ${script}`;
  }

  if (manager === "yarn") {
    return `yarn workspace ${pkg.name} ${script}`;
  }

  return pkg.dir === "" ? `${manager} run ${script}` : `cd ${pkg.dir} && ${manager} run ${script}`;
};

export const needsOf = (
  files: readonly string[],
  packageOf: (file: string) => Package | undefined,
  manager: string,
) => {
  const found = new Map<string, Need>();

  const need = (kind: Kind, pkg: Package, command: string) => {
    found.set(`${kind} ${pkg.dir}`, { command, kind, pkg });
  };

  for (const file of files) {
    const pkg = INERT.test(file) ? undefined : packageOf(file);

    if (pkg !== undefined) {
      const lint = STATIC_SCRIPTS.find((script) => pkg.scripts.includes(script));

      if (lint !== undefined) {
        need("static", pkg, run(manager, pkg, lint));
      }

      if (pkg.scripts.includes("test")) {
        need("test", pkg, run(manager, pkg, "test"));
      }

      const start = RUN_SCRIPTS.find((script) => pkg.scripts.includes(script));

      if (start !== undefined && !TEST_FILE.test(file)) {
        need("e2e", pkg, `${run(manager, pkg, start)}, then drive the change`);
      }
    }
  }

  return ORDER.flatMap((kind) => [...found.values()].filter((one) => one.kind === kind));
};

const escape = (text: string) => text.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");

const FLOWS = /\be2e\s+(?<args>[^;&|<>]+)/gu;

const isFlowOf = (command: string, dir: string) => {
  const app = dir.split("/").at(-1) ?? "";

  const flows = [...command.matchAll(FLOWS)].flatMap(({ groups = {} }) =>
    (groups.args ?? "").trim().split(/\s+/u),
  );

  return app !== "" && flows.some((flow) => flow === app || flow.startsWith(`${app}-`));
};

const names = (command: string, { dir, name }: Package) =>
  isFlowOf(command, dir) ||
  new RegExp(`(?:^|[\\s='"])${escape(name)}(?:$|[\\s'"])`, "u").test(command) ||
  (dir !== "" && new RegExp(`(?:^|[\\s='"/])${escape(dir)}(?:$|[\\s'"/])`, "u").test(command));

const FILTERED = /(?:^|\s)(?:-F|--filter|--dir|-C)(?:[\s=])|\bworkspace\s/u;
const CD = /(?:^|[\s;&|(])cd\s+(?<to>[^\s;&|)]+)/gu;

const cdsSomewhere = (command: string) =>
  [...command.matchAll(CD)].some(({ groups = {} }) => {
    const to = groups.to ?? "";
    const isAnywhere = to.startsWith("/") || to.startsWith("~") || to === "-";

    return (
      !isAnywhere && to.split("/").some((part) => part !== "" && part !== "." && part !== "..")
    );
  });

const isAimed = (command: string) => FILTERED.test(command) || cdsSomewhere(command);

export const countsFor = (command: string, pkg: Package, packages: readonly Package[]) =>
  names(command, pkg) || (!isAimed(command) && !packages.some((other) => names(command, other)));

const UNVERIFIED =
  /^[\s>*_`-]*unverified[\s*_`:]*(?<kind>static|test|build|e2e)\b[\s*_`]*[—–:-]*\s*(?<why>.+)$/gimu;

export const unverifiedOf = (reply: string) => {
  const waived = new Map<Kind, string>();

  for (const { groups = {} } of reply.matchAll(UNVERIFIED)) {
    const kind = ORDER.find((one) => one === groups.kind?.toLowerCase());

    if (kind !== undefined && !waived.has(kind)) {
      waived.set(kind, (groups.why ?? "").trim());
    }
  }

  return waived;
};

const WORST: readonly State[] = ["fail", "none", "stale", "pass"];

export const checksOf = (
  ledger: Ledger,
  needs: readonly Need[],
  waived: ReadonlyMap<Kind, string>,
) => {
  const packages = needs.map((one) => one.pkg);

  return ORDER.flatMap<Check>((kind) => {
    const ofKind = needs.filter((one) => one.kind === kind);

    if (ofKind.length === 0) {
      return [];
    }

    const states = ofKind.map(({ command, pkg }) => ({
      command,
      state: stateOf(ledger, kind, (step) => countsFor(step.label, pkg, packages)),
    }));

    const state = WORST.find((one) => states.some((each) => each.state === one)) ?? "pass";
    const why = waived.get(kind);

    if (state !== "pass" && why !== undefined) {
      return [{ hint: why, kind, mark: "waived" }];
    }

    const open = states.filter((each) => each.state !== "pass");
    const hint = (open.length > 0 ? open : states).map((each) => each.command).join("; ");

    return [{ hint, kind, mark: state }];
  });
};

export const gapsOf = (checks: readonly Check[]) =>
  checks.filter((check) => check.mark !== "pass" && check.mark !== "waived");

export const isWaitingOn = (tasks: readonly { type: string }[]) =>
  tasks.some((task) => task.type !== "shell");

const SHIP = /\bgit\s+(?:-C\s+\S+\s+)?push\b|\bgh\s+pr\s+create\b/u;
const SHIP_TOOLS = new Set(["mcp__github__create_pull_request"]);

export const isShipping = (tool: string, command: string) =>
  tool === "Bash" ? SHIP.test(command) : SHIP_TOOLS.has(tool);

export const isAsking = (reply: string) =>
  reply.trimEnd().split("\n").at(-1)?.trimEnd().endsWith("?") === true;

const STANDING: Readonly<Record<Mark, string>> = {
  fail: "failed after your last edit",
  none: "never ran",
  pass: "passed",
  stale: "ran before your last edit",
  waived: "can't run here",
};

const E2E =
  "agent-browser against the dev server, curl against a local route, or claude --plugin-dir for a plugin";

export const gapText = (gaps: readonly Check[]) =>
  [
    "mod-dev: this change isn't proven yet. Before you say it's done:",
    ...gaps.map((gap) => {
      const how = gap.kind === "e2e" ? `${gap.hint} (${E2E})` : gap.hint;

      return `- ${gap.kind} ${STANDING[gap.mark]}: ${how}`;
    }),
    "If one truly can't run here, say so in your reply on a line of its own, `Unverified: <check> — <why>`, and the reviewer will weigh the reason.",
  ].join("\n");

export const reviewText = (verdict: string, reasons: readonly string[], fixes: readonly string[]) =>
  [
    `mod-dev: the reviewer says ${verdict}${reasons.length > 0 ? ` (${reasons.join("; ")})` : ""}. Fix these, then check again:`,
    ...fixes.map((fix, i) => `${i + 1}. ${fix}`),
    "If a finding is wrong, say why in your reply instead; the reviewer reads it.",
  ].join("\n");

export const BAR = `mod-dev holds this session to one rule: never say a change is done before it is proven.
- Before writing, find the precedent: the sibling file, the other callers, the package's own way of doing it, and the docs of the installed version (node_modules) for APIs you use. Follow it, and name what you followed in your reply.
- After your last edit, run the checks the change needs: typecheck and lint, the tests, and drive the change for real where it runs (a browser, a request, the built CLI).
- A check that can't run here goes in your reply on a line of its own: \`Unverified: <static|test|e2e> — <why>\`.
When you stop with edits, mod-dev checks this and has a separate reviewer read the change; it sends you back if anything is missing.`;

export const dirsUp = (file: string) => {
  const parts = file.split("/").slice(0, -1);

  return [...[...parts.keys()].map((n) => parts.slice(0, parts.length - n).join("/")), ""];
};

const fieldsOf = (json: string) => {
  try {
    const parsed: unknown = JSON.parse(json);

    return parsed instanceof Object ? parsed : {};
  } catch {
    return null;
  }
};

const nameOf = (json: string, dir: string) => {
  const fields = fieldsOf(json);

  try {
    return fields !== null && "name" in fields && fields.name !== undefined
      ? String.prototype.valueOf.call(fields.name)
      : dir || ".";
  } catch {
    return dir || ".";
  }
};

const scriptsOf = (json: string) => {
  const fields = fieldsOf(json);

  return fields !== null && "scripts" in fields && fields.scripts instanceof Object
    ? Object.keys(fields.scripts)
    : [];
};

export const packageFrom = (dir: string, json: string) =>
  fieldsOf(json) === null
    ? undefined
    : ({ dir, name: nameOf(json, dir), scripts: scriptsOf(json) } satisfies Package);

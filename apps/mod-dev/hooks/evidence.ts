import { EDIT_TOOLS, KINDS, effectOf } from "./commands.ts";
import type { Call, Kind } from "./commands.ts";
import { withoutHeredocs } from "./shell.ts";

export type State = "pass" | "fail" | "stale" | "none";

export interface Use extends Call {
  output: string;
  agentId?: string;
}

export interface Row {
  role: "user" | "assistant";
  text: string;
  toolUses: readonly Use[];
}

export interface Step {
  index: number;
  label: string;
  kinds: Kind[];
  isEdit: boolean;
  isPassed: boolean;
  tail: string;
}

export interface Ledger {
  steps: Step[];
  files: string[];
  lastEdit: number;
  total: number;
}

const FAILED = [
  /\b[1-9]\d* (?:errors?|failed|failing|failures?)\b/u,
  /^(?:#|ℹ) fail [1-9]/mu,
  /\berror TS\d+/u,
  /^(?:FAIL|--- FAIL|\(fail\))/mu,
  /^\s*[1-9]\d* fail$/mu,
  /:\d+:\d+: error\b|^error(?:\[\w+\])?:/mu,
  /^\s*Failed:\s+\S/mu,
  /test result: FAILED/u,
  /\bERR_PNPM_|\bELIFECYCLE\b|^npm ERR!/mu,
];

export const MARKS: Readonly<Record<State, string>> = {
  fail: "✗",
  none: "–",
  pass: "✓",
  stale: "stale",
};

const MAX_STEPS = 80;

export const looksFailed = (output: string) => FAILED.some((pattern) => pattern.test(output));

const relativeTo = (path: string, root: string) =>
  path.startsWith(`${root}/`) ? path.slice(root.length + 1) : path;

const labelOf = (use: Use) => {
  const command = withoutHeredocs(use.command);
  const flat = (use.tool === "Bash" ? command : use.tool).replaceAll(/\s+/gu, " ").trim();

  return flat.length > 160 ? `${flat.slice(0, 159)}…` : flat;
};

const tailOf = (output: string) => output.trimEnd().split("\n").slice(-8).join("\n").slice(-600);

export const usesOf: (
  rows: readonly Row[],
  agents: ReadonlyMap<string, readonly Row[]>,
) => Use[] = (rows, agents) =>
  rows.flatMap((row) =>
    row.toolUses.flatMap((use) => {
      const calls = use.agentId === undefined ? undefined : agents.get(use.agentId);

      return calls === undefined ? [use] : [use, ...usesOf(calls, agents)];
    }),
  );

export const ledgerOf = (uses: readonly Use[], root: string) => {
  const ledger: Ledger = { files: [], lastEdit: -1, steps: [], total: uses.length };

  for (const [index, use] of uses.entries()) {
    const effect = effectOf(use, root);

    if (!effect.isQuiet) {
      const isPassed = !use.isError && !(effect.isMasked && looksFailed(use.output));
      const isFileEdit = effect.isEdit && EDIT_TOOLS.has(use.tool);
      const file = relativeTo(use.file, root);
      ledger.steps.push({
        index,
        isEdit: effect.isEdit,
        isPassed,
        kinds: effect.kinds,
        label: isFileEdit ? file : labelOf(use),
        tail: isPassed ? "" : tailOf(use.output),
      });

      if (effect.isEdit) {
        ledger.lastEdit = index;
      }

      if (isFileEdit && !ledger.files.includes(file)) {
        ledger.files.push(file);
      }
    }
  }

  return ledger;
};

export const stateOf = (
  ledger: Ledger,
  kind: Kind,
  isFor: (step: Step) => boolean = () => true,
) => {
  const last = ledger.steps.findLast((step) => step.kinds.includes(kind) && isFor(step));

  if (last === undefined) {
    return "none" satisfies State;
  }

  if (last.index < ledger.lastEdit) {
    return "stale" satisfies State;
  }

  return (last.isPassed ? "pass" : "fail") satisfies State;
};

const partsOf = (ledger: Ledger) =>
  KINDS.flatMap((kind) => {
    const state = stateOf(ledger, kind);

    return kind === "build" && state === "none" ? [] : [`${kind} ${MARKS[state]}`];
  });

export const statusOf = (ledger: Ledger) =>
  ledger.lastEdit === -1 ? undefined : `verified: ${partsOf(ledger).join(" · ")}`;

const stepLine = (step: Step, lastEdit: number) => {
  const what: string[] = [];

  if (step.kinds.length > 0) {
    what.push(
      step.kinds.join("+"),
      step.isPassed ? "pass" : "FAIL",
      step.index < lastEdit ? "stale" : "fresh",
    );
  } else if (!step.isEdit) {
    what.push(step.isPassed ? "ran" : "ran, failed");
  }

  if (step.isEdit) {
    what.push("edit");
  }

  return `${String(step.index).padStart(5)}  ${what.join(" ")}  ${step.label}`;
};

export const ledgerText = (ledger: Ledger) => {
  const edits = ledger.steps.filter((step) => step.isEdit).length;

  const head =
    ledger.lastEdit === -1
      ? `No edits through tools in ${ledger.total} tool calls.`
      : `${edits} edit${edits === 1 ? "" : "s"}; the last at step ${ledger.lastEdit} of ${ledger.total} tool calls.`;

  const steps = ledger.steps.slice(-MAX_STEPS);

  const lines = steps.flatMap((step) => [
    stepLine(step, ledger.lastEdit),
    ...(step.tail ? step.tail.split("\n").map((line) => `         | ${line}`) : []),
  ]);

  const skipped = ledger.steps.length - steps.length;
  const now = KINDS.map((kind) => `${kind} ${stateOf(ledger, kind)}`).join(", ");

  return [
    head,
    `Files edited: ${ledger.files.join(", ") || "none"}`,
    ...(skipped > 0 ? [`(${skipped} earlier steps left out)`] : []),
    ...lines,
    `Now: ${now}`,
  ].join("\n");
};

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createTestApp } from "tui";

import { createApp } from "./app.ts";

const open = (columns: number, rows: number) => {
  const quits: string[] = [];

  const app = createTestApp({
    ...createApp({
      quit: () => {
        quits.push("quit");
      },
    }),
    columns,
    rows,
  });

  app.settle();

  return { app, quits };
};

describe("dashboard", () => {
  const wide = open(140, 48);
  const narrow = open(80, 24);
  const moving = open(120, 40);
  const calling = open(120, 40);
  const leaving = open(120, 40);

  it("draws every panel on a wide terminal", () => {
    for (const title of ["KYH.IO", "IDENTITY", "GYROSCOPE", "STATUS", "DIRECTORY"]) {
      assert.ok(wide.app.find(title), `${title} is on screen`);
    }
  });

  it("drops the left column on a narrow terminal", () => {
    assert.ok(narrow.app.find("DIRECTORY"));
    assert.equal(narrow.app.find("IDENTITY"), null);
  });

  it("moves the selection with j and k", () => {
    const { app } = moving;

    assert.ok(app.find("▶ 01"));
    app.press("j");
    assert.ok(app.find("▶ 02"));
    app.press("k");
    assert.ok(app.find("▶ 01"));
  });

  it("opens comms with c and leaves with escape", () => {
    const { app } = calling;

    app.press("c");
    assert.ok(app.find("COMMS // UPLINK"));
    app.press("escape");
    assert.ok(app.find("DIRECTORY"));
  });

  it("quits on q", () => {
    const { app, quits } = leaving;

    app.press("q");
    assert.deepEqual(quits, ["quit"]);
  });
});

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
  it("draws every panel on a wide terminal", () => {
    const { app } = open(140, 48);

    for (const title of ["KYH.IO", "IDENTITY", "GYROSCOPE", "STATUS", "DIRECTORY"]) {
      assert.ok(app.find(title), `${title} is on screen`);
    }
  });

  it("drops the left column on a narrow terminal", () => {
    const { app } = open(80, 24);

    assert.ok(app.find("DIRECTORY"));
    assert.equal(app.find("IDENTITY"), null);
  });

  it("moves the selection with j and k", () => {
    const { app } = open(120, 40);

    assert.ok(app.find("▶ 01"));
    app.press("j");
    assert.ok(app.find("▶ 02"));
    app.press("k");
    assert.ok(app.find("▶ 01"));
  });

  it("opens comms with c and leaves with escape", () => {
    const { app } = open(120, 40);

    app.press("c");
    assert.ok(app.find("COMMS // UPLINK"));
    app.press("escape");
    assert.ok(app.find("DIRECTORY"));
  });

  it("quits on q", () => {
    const { app, quits } = open(120, 40);

    app.press("q");
    assert.deepEqual(quits, ["quit"]);
  });
});

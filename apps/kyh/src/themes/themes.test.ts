import assert from "node:assert/strict";
import test from "node:test";

import { FOLLOWERS } from "./followers.ts";
import { DEFAULT_THEME, THEMES, themeOn, windowIn } from "./index.ts";

const on = (year: number, month: number, day: number) => themeOn(new Date(year, month - 1, day));

test("the calendar picks each holiday's theme, and the default between them", () => {
  assert.equal(on(2026, 1, 1), DEFAULT_THEME);
  assert.equal(on(2026, 2, 17), "lunarNewYear");
  assert.equal(on(2026, 2, 14), "valentines");
  assert.equal(on(2026, 3, 17), "stPatricks");
  assert.equal(on(2026, 4, 5), "easter");
  assert.equal(on(2026, 4, 6), "easter");
  assert.equal(on(2026, 7, 4), DEFAULT_THEME);
  assert.equal(on(2026, 10, 17), DEFAULT_THEME);
  assert.equal(on(2026, 10, 18), "halloween");
  assert.equal(on(2026, 11, 2), "halloween");
  assert.equal(on(2026, 11, 3), DEFAULT_THEME);
  assert.equal(on(2026, 11, 26), "thanksgiving");
  assert.equal(on(2026, 11, 30), "thanksgiving");
  assert.equal(on(2026, 12, 1), "christmas");
  assert.equal(on(2026, 12, 31), "christmas");
});

test("where two overlap, the one listed first runs", () => {
  assert.equal(on(2029, 2, 12), "lunarNewYear");
  assert.equal(on(2029, 2, 10), "valentines");
  assert.equal(on(2035, 3, 19), "stPatricks");
  assert.equal(on(2035, 3, 20), "easter");
});

test("Christmas runs all of December, even when Thanksgiving falls late", () => {
  for (let year = 2024; year <= 2040; year += 1) {
    for (let day = 1; day <= 31; day += 1) {
      assert.equal(on(year, 12, day), "christmas", `${year}-12-${day}`);
    }
  }

  assert.equal(on(2025, 11, 30), "thanksgiving");
  assert.equal(on(2030, 11, 30), "thanksgiving");
});

test("each theme is whole: one id, its art, confetti, and only the default runs always, keeps the visitor's light or dark wears the sun or moon, and only it has nothing following the mouse", () => {
  assert.equal(new Set(THEMES.map(({ id }) => id)).size, THEMES.length);

  for (const theme of THEMES) {
    assert.ok(theme.art.layers.length > 0, theme.id);
    assert.ok(theme.confetti.length > 0, theme.id);
    assert.equal("days" in theme, theme.id !== DEFAULT_THEME, theme.id);
    assert.equal(theme.tint === null, theme.id === DEFAULT_THEME, theme.id);
    assert.equal(theme.mode === null, theme.id === DEFAULT_THEME, theme.id);
    assert.equal(theme.glyph === null, theme.id === DEFAULT_THEME, theme.id);
    assert.equal(FOLLOWERS[theme.id] === null, theme.id === DEFAULT_THEME, theme.id);
  }
});

test("every theme's days fall within one year, as the calendar looks only in the day's own", () => {
  for (const theme of THEMES) {
    for (let year = 2024; year <= 2040; year += 1) {
      const days = windowIn(theme, year);
      const inYear = (key: number) => Math.floor(key / 10_000) === year;
      assert.ok(
        days === null || (inYear(days[0]) && inYear(days[1]) && days[0] <= days[1]),
        `${theme.id} ${year}`,
      );
    }
  }
});

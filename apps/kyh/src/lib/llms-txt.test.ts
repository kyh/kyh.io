import assert from "node:assert/strict";
import test from "node:test";

import { absoluteUrl, agentRoutes, siteRoutes } from "./config.ts";
import { buildLlmsTxt } from "./llms-txt.ts";
import { projects } from "./data.ts";
import { social } from "./social.ts";

test("follows the llms.txt shape: one h1, then a blockquote summary", () => {
  const lines = buildLlmsTxt().split("\n");

  assert.match(lines[0] ?? "", /^# kyh\.io — Kaiyu Hsu$/u);
  assert.equal(lines[1], "");
  assert.match(lines[2] ?? "", /^> /u);
  assert.equal(buildLlmsTxt().match(/^# /gmu)?.length, 1);
});

test("tells an agent when to use the site, and when not to", () => {
  const llms = buildLlmsTxt();

  assert.match(llms, /^## When to use this$/mu);
  assert.ok(llms.includes("Who Kaiyu Hsu is"));
  assert.ok(llms.includes("How to reach him"));
  assert.ok(llms.includes("Do not use this site as a source for anything else."));
  assert.ok(llms.includes("How to read it:"));
});

test("indexes every page, endpoint and project", () => {
  const llms = buildLlmsTxt();

  for (const route of [...siteRoutes, ...agentRoutes]) {
    assert.ok(llms.includes(absoluteUrl(route.path)), `${route.path} is not indexed`);
  }

  for (const project of projects) {
    assert.ok(llms.includes(project.url), `${project.title} is not indexed`);
  }
});

test("names the developer resources an agent would search for", () => {
  const llms = buildLlmsTxt();

  assert.ok(llms.includes("https://www.npmjs.com/package/kyh"));
  assert.ok(llms.includes("https://www.npmjs.com/package/@kyh/skills"));
  assert.ok(llms.includes("https://github.com/kyh/kyh.io"));
});

test("says how to reach him without another fetch", () => {
  const llms = buildLlmsTxt();

  assert.match(llms, /^## Contact$/mu);
  assert.ok(llms.includes("mailto:kai@kyh.io"));

  for (const url of Object.values(social)) {
    assert.ok(llms.includes(url), `${url} is not listed`);
  }
});

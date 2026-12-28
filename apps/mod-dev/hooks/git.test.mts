import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";

import { DIFF_SCRIPT, parseDiff } from "./git.ts";

const git = (cwd: string, ...args: string[]) =>
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], {
    cwd,
    encoding: "utf-8",
  });

const run = (cwd: string, ref = "") =>
  spawnSync("sh", ["-c", DIFF_SCRIPT, "score", ref], { cwd, encoding: "utf-8" });

type Run = ReturnType<typeof run>;

const commitAll = (cwd: string, message: string) => {
  git(cwd, "add", "-A");
  git(cwd, "commit", "-qm", message);
};

describe("DIFF_SCRIPT", () => {
  const folders: string[] = [];

  const folder = () => {
    const made = mkdtempSync(path.join(tmpdir(), "mod-dev-"));
    folders.push(made);

    return made;
  };

  after(() => {
    for (const made of folders) {
      rmSync(made, { force: true, recursive: true });
    }
  });

  describe("on a branch with commits, edits and untracked files", () => {
    let mergeBase = "";
    let index = "";
    let whole: Run;
    let fromHead: Run;
    let fromNowhere: Run;

    before(() => {
      const repo = folder();
      git(repo, "init", "-q", "-b", "main");
      writeFileSync(path.join(repo, "a.ts"), "export const a = 1;\n");
      commitAll(repo, "base");
      git(repo, "checkout", "-qb", "feature");
      writeFileSync(path.join(repo, "b.ts"), "export const b = 2;\n");
      commitAll(repo, "add b");
      writeFileSync(path.join(repo, "a.ts"), "export const a = 3;\n");
      writeFileSync(path.join(repo, "new.ts"), "export const fresh = true;\n");
      writeFileSync(path.join(repo, "pnpm-lock.yaml"), "lockfileVersion: 9\n");
      mergeBase = git(repo, "merge-base", "HEAD", "main").trim();
      whole = run(repo);
      index = git(repo, "status", "--porcelain");
      fromHead = run(repo, "HEAD");
      fromNowhere = run(repo, "nope");
    });

    it("diffs them all against the merge base", () => {
      assert.equal(whole.status, 0);
      const diff = parseDiff(whole.stdout);
      assert.equal(diff.base, mergeBase);
      assert.equal(diff.against, "main");
      assert.match(
        diff.stat,
        /a\.ts[\s\S]*b\.ts[\s\S]*new\.ts[\s\S]*pnpm-lock\.yaml[\s\S]*4 files changed/u,
      );
      assert.match(diff.patch, /\+export const a = 3;/u);
      assert.match(diff.patch, /\+export const b = 2;/u);
      assert.match(diff.patch, /\+export const fresh = true;/u);
      assert.doesNotMatch(diff.patch, /lockfileVersion/u);
    });

    it("leaves the real index alone", () => {
      assert.equal(index, " M a.ts\n?? new.ts\n?? pnpm-lock.yaml\n");
    });

    it("measures from a ref when given one, and says when it names no commit", () => {
      const diff = parseDiff(fromHead.stdout);
      assert.equal(diff.against, "HEAD");
      assert.doesNotMatch(diff.stat, /b\.ts/u);
      assert.equal(fromNowhere.status, 2);
      assert.equal(fromNowhere.stderr.trim(), "nope is not a commit");
    });
  });

  describe("with nothing to diff", () => {
    let onCleanTree: Run;
    let outsideRepo: Run;

    before(() => {
      const clean = folder();
      git(clean, "init", "-q", "-b", "main");
      writeFileSync(path.join(clean, "a.ts"), "1\n");
      commitAll(clean, "base");
      onCleanTree = run(clean);
      outsideRepo = run(folder());
    });

    it("has nothing to show on a clean tree", () => {
      const diff = parseDiff(onCleanTree.stdout);
      assert.deepEqual({ ...diff, base: "" }, { against: "main", base: "", patch: "", stat: "" });
    });

    it("exits 3 outside a repository", () => {
      assert.equal(outsideRepo.status, 3);
    });
  });
});

import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { registerGlobalAgentsMd } from "../extensions/index.ts";

function withTempDir(run) {
  const directory = mkdtempSync(join(tmpdir(), "pi-global-agents-md-"));
  try {
    run(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function makeHandler(filePath, options = {}) {
  let handler;
  const pi = {
    on(event, callback) {
      assert.equal(event, "before_agent_start");
      handler = callback;
    },
  };
  registerGlobalAgentsMd(pi, { filePath, ...options });
  assert.equal(typeof handler, "function");
  return handler;
}

function runHandler(handler, systemPromptOptions, sessionFile = "/sessions/main.jsonl") {
  handler(
    { systemPromptOptions },
    { sessionManager: { getSessionFile: () => sessionFile } },
  );
}

test("prepends the full file and reads it again on the next run", () => {
  withTempDir((directory) => {
    const filePath = join(directory, "AGENTS.md");
    const existing = { path: "/project/AGENTS.md", content: "project rules" };
    writeFileSync(filePath, "global rules\n");
    const handler = makeHandler(filePath);
    const first = { contextFiles: [existing] };

    runHandler(handler, first);
    assert.deepEqual(first.contextFiles, [
      { path: filePath, content: "global rules\n" },
      existing,
    ]);

    writeFileSync(filePath, "updated global rules\n");
    const next = { contextFiles: [] };
    runHandler(handler, next);
    assert.deepEqual(next.contextFiles, [
      { path: filePath, content: "updated global rules\n" },
    ]);
  });
});

test("skips disabled runs and Pi subsessions", () => {
  withTempDir((directory) => {
    const filePath = join(directory, "AGENTS.md");
    writeFileSync(filePath, "global rules");

    const disabledOptions = { contextFiles: [] };
    runHandler(makeHandler(filePath, { disabled: true }), disabledOptions);
    assert.deepEqual(disabledOptions.contextFiles, []);

    const subsessionOptions = { contextFiles: [] };
    const subsession = join(directory, "subsessions", "child.jsonl");
    runHandler(makeHandler(filePath), subsessionOptions, subsession);
    assert.deepEqual(subsessionOptions.contextFiles, []);
  });
});

test("does not add an already-loaded file or duplicate contents", () => {
  withTempDir((directory) => {
    const filePath = join(directory, "AGENTS.md");
    const content = "global rules";
    writeFileSync(filePath, content);

    const samePath = { contextFiles: [{ path: filePath, content: "different" }] };
    runHandler(makeHandler(filePath), samePath);
    assert.equal(samePath.contextFiles.length, 1);

    const sameContent = { contextFiles: [{ path: "/another/AGENTS.md", content }] };
    runHandler(makeHandler(filePath), sameContent);
    assert.equal(sameContent.contextFiles.length, 1);
  });
});

test("leaves context unchanged when the file is absent or blank", () => {
  withTempDir((directory) => {
    const absent = { contextFiles: [] };
    runHandler(makeHandler(join(directory, "missing.md")), absent);
    assert.deepEqual(absent.contextFiles, []);

    const filePath = join(directory, "blank.md");
    writeFileSync(filePath, " \n\t");
    const blank = { contextFiles: [] };
    runHandler(makeHandler(filePath), blank);
    assert.deepEqual(blank.contextFiles, []);
  });
});

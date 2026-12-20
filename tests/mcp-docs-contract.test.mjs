import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { checkHostedTools, checkNoOldToolNames } from "../scripts/check-mcp-docs-contract.mjs";

test("hosted MCP page documents exactly the search and execute tools", () => {
  const page = readFileSync(resolve("ai-integrations/mcp/index.mdx"), "utf8");
  checkHostedTools(page);
  const extra = page.replace("| `execute` |", "| `mailbox_list_messages` | Lists messages. |\n| `execute` |");
  assert.throws(() => checkHostedTools(extra), /exactly search and execute/);
  assert.throws(() => checkHostedTools(page.replace("## Hosted tools", "## Tools")), /exactly search and execute/);
});

test("published docs name no retired MCP tools", (t) => {
  checkNoOldToolNames(resolve("."));
  const root = mkdtempSync(join(tmpdir(), "mcp-docs-old-tools-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "guides/node_modules"), { recursive: true }); mkdirSync(join(root, "automation"));
  writeFileSync(join(root, "changelog.mdx"), "Removed `qubrics_mailbox_list_messages`.\n");
  writeFileSync(join(root, "automation/ledger.mdx"), "`mailbox_get_message`\n");
  writeFileSync(join(root, "guides/node_modules/vendor.mdx"), "`mailbox_get_message`\n");
  writeFileSync(join(root, "guides/page.mdx"), "Set `management_base_url`.\n");
  checkNoOldToolNames(root);
  writeFileSync(join(root, "guides/page.mdx"), "Set `management_base_url`.\nCall `sending_send_email`.\n");
  assert.throws(() => checkNoOldToolNames(root), /retired MCP tools: guides\/page\.mdx:2/);
});

test("the check command runs without any SDK checkout", () => {
  const run = spawnSync(process.execPath, [resolve("scripts/check-mcp-docs-contract.mjs")], { encoding: "utf8", env: { PATH: process.env.PATH } });
  assert.equal(run.status, 0, run.stderr);
});

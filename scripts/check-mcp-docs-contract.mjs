import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const hostedTools = ["search", "execute"];

export function checkHostedTools(page) {
  const section = page.split(/^## Hosted tools\r?$/m)[1]?.split(/^## /m)[0] ?? "";
  const documented = [...section.matchAll(/^\| `([^`]+)` \|/gm)].map((match) => match[1]);
  assert.deepEqual(documented, hostedTools, "Hosted tools table must list exactly search and execute");
}

// Every retired per-operation tool name has this shape; changelog.mdx keeps its history.
const oldToolName = /\b(?:qubrics_)?(?:mailbox|management|sending)_(?:batch|check|control|count|create|delete|get|list|read|request|resume|search|send|suspend|test|update|upload|verify|wait)_[a-z_]+\b/;
const unpublished = new Set([".git", ".claude", ".tmp", "node_modules", "automation", "evidence", "drafts"]);

function publishedPages(root, dir = "") {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return unpublished.has(entry.name) ? [] : publishedPages(root, path);
    return entry.name.endsWith(".mdx") && path !== "changelog.mdx" ? [path] : [];
  });
}

export function checkNoOldToolNames(root) {
  const hits = publishedPages(root).flatMap((path) => readFileSync(join(root, path), "utf8").split("\n").flatMap((line, index) => oldToolName.test(line) ? [`${path}:${index + 1}`] : []));
  assert.deepEqual(hits, [], `Docs must not name retired MCP tools: ${hits.join(", ")}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    checkHostedTools(readFileSync(resolve("ai-integrations/mcp/index.mdx"), "utf8"));
    checkNoOldToolNames(resolve("."));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

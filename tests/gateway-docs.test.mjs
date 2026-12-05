import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("gateway guide covers the public launch contract", async () => {
  const [page, docsConfig] = await Promise.all([
    read("developer-tools/gateway.mdx"),
    read("docs.json").then(JSON.parse),
  ]);

  for (const term of [
    "https://api.qubrics.com",
    "/v1/enrichment/validate-email",
    "/v1/search",
    "/v1/execute",
    "/v1/account/get-supplier-order",
    "/v1/account/set-supplier-order",
    "/v1/account/usage",
    "$0.0039",
    "$0.0195",
    "waterfall",
    "served_by",
    "valid",
    "invalid",
    "catch_all",
    "disposable",
    "unknown",
    "Retry-After",
    "Paid calls",
    "50 per second",
    "Other free calls",
    "100 per second",
    "balance_microdollars",
    "amount_needed_microdollars",
    "top_up_url",
    "owner_invite_url",
    "insufficient_balance",
    "key_spend_limit_exceeded",
    "503",
    "24 hours",
    "default page size is 25",
  ]) {
    assert.ok(page.includes(term), `gateway guide must contain ${term}`);
  }

  const developerTools = docsConfig.navigation.tabs
    .find(({ tab }) => tab === "Guides")
    .groups.find(({ group }) => group === "Developer tools");
  assert.ok(developerTools.pages.includes("developer-tools/gateway"));
  const gatewayTab = docsConfig.navigation.tabs.find(({ tab }) => tab === "Gateway API");
  assert.equal(gatewayTab.openapi.source, "openapi-gateway.json");
  assert.deepEqual(gatewayTab.groups.at(-1).pages, [
    "POST /v1/account/get-supplier-order",
    "POST /v1/account/set-supplier-order",
    "POST /v1/account/usage",
  ]);
  assert.doesNotMatch(page, /MillionVerifier|ZeroBounce|millionverifier|zerobounce/);
});

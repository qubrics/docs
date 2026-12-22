import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const readDocsFile = (path) =>
  readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("documents every supported CLI release archive", async () => {
  const cli = await readDocsFile("developer-tools/cli.mdx");

  assert.match(cli, /https:\/\/github\.com\/qubrics\/qubrics-sdk\/releases/);
  for (const platform of [
    "linux-x64",
    "linux-arm64",
    "darwin-x64",
    "darwin-arm64",
    "win32-x64",
  ]) {
    assert.ok(cli.includes("`" + platform + "`"), platform);
  }
});

test("links service status from each relevant troubleshooting page", async () => {
  for (const path of [
    "monitoring/dashboard-logs.mdx",
    "monitoring/deliverability.mdx",
    "api/errors.mdx",
  ]) {
    const page = await readDocsFile(path);
    assert.match(
      page,
      /<Card title="Service status" icon="chart-line" href="https:\/\/status\.qubrics\.com">/,
      path,
    );
  }
});

test("documents the Rust SDK as one crate with three API modules", async () => {
  const [rust, index, versioning, docsConfig] = await Promise.all([
    readDocsFile("developer-tools/sdks/rust.mdx"),
    readDocsFile("developer-tools/sdks/index.mdx"),
    readDocsFile("developer-tools/sdks/versioning-support.mdx"),
    readDocsFile("docs.json").then(JSON.parse),
  ]);

  assert.match(rust, /title: "Rust SDK"/);
  assert.match(rust, /cargo add qubrics@1\.4\.0/);
  assert.match(
    rust,
    /Rust 1\.82 requires a compatible application `Cargo\.lock`\. Use stable Rust for fresh installs\./,
  );
  assert.match(rust, /qubrics::sending/);
  assert.match(rust, /qubrics::mailbox/);
  assert.match(rust, /qubrics::management/);
  assert.match(rust, /Sending has typed request and response models/);
  assert.match(
    rust,
    /Mailbox and Management expose typed surface clients with raw JSON helpers/,
  );
  assert.match(rust, /EmailSendRequest::new/);
  assert.match(rust, /response\.request_id\(\)/);
  assert.match(rust, /qubrics::Error::Api/);
  assert.match(rust, /error\.request_id/);

  assert.match(index, /"Rust"/);
  assert.match(
    index,
    /\| Rust \| `qubrics` \| `sending`, `mailbox`, and `management` modules inside the `qubrics` crate \|/,
  );
  assert.match(
    versioning,
    /\| crates\.io \| `qubrics` \| `1\.0\.0` \| `qubrics::sending`, `qubrics::mailbox`, `qubrics::management` \|/,
  );

  const sdkGroup = docsConfig.navigation.tabs
    .find(({ tab }) => tab === "Guides")
    .groups.find(({ group }) => group === "Developer tools")
    .pages.find(({ group }) => group === "SDKs");
  assert.deepEqual(sdkGroup.pages.slice(-3), [
    "developer-tools/sdks/ruby",
    "developer-tools/sdks/rust",
    "developer-tools/sdks/versioning-support",
  ]);
});

// Live updates (qubrics#1301, spec A28). Mirrors openapi/asyncapi-mailbox-events.json in qubrics/qubrics.
const STREAM_EVENT_TYPES = [
  "message.received",
  "message.received.spam",
  "message.delivered",
  "message.bounced",
  "message.complained",
  "message.rejected",
  "message.delivery_delayed",
  "mailbox.changed",
  "message.sent",
];

const headingSlugs = (page) =>
  [...page.replace(/^```[\s\S]*?^```/gm, "").matchAll(/^#{1,6} (.+)$/gm)].map(([, heading]) =>
    heading
      .toLowerCase()
      .replace(/[^a-z0-9 -]/g, "")
      .trim()
      .replace(/ +/g, "-"),
  );

test("documents the live updates socket contract", async () => {
  const page = await readDocsFile("developer-tools/mailbox-api/live-updates.mdx");

  assert.match(page, /wss:\/\/app\.qubrics\.com\/api\/v1\/mailbox\/events/);
  for (const type of [
    ...STREAM_EVENT_TYPES,
    "subscribe",
    "subscribed",
    "sync_required",
    "error",
  ]) {
    assert.ok(page.includes("`" + type + "`"), type);
  }
  for (const code of ["1002", "1009", "1012", "4001", "4008"]) {
    assert.ok(page.includes("`" + code + "`"), code);
  }
  for (const code of [
    "invalid_message",
    "unknown_event_type",
    "too_many_mailboxes",
    "mailbox_not_readable",
    "mailbox_not_active",
    "authentication_required",
    "service_unavailable",
  ]) {
    assert.ok(page.includes("`" + code + "`"), code);
  }
  assert.match(page, /connected sender[^.]*`message\.sent` only/i);
  assert.match(page, /bounce[^.]*incoming mail/i);
  assert.match(page, /both `message\.received` and `mailbox\.changed`/);
  for (const sample of [
    "connectMailboxEvents",
    "MailboxEventSocket",
    "OpenEventStream",
    "new EventStream(",
    "mailbox:stream-events --socket",
  ]) {
    assert.ok(page.includes(sample), sample);
  }
});

test("lists every stream event type on the event stream and webhook pages", async () => {
  for (const path of [
    "developer-tools/mailbox-api/sync.mdx",
    "webhooks/setup.mdx",
  ]) {
    const page = await readDocsFile(path);
    for (const type of STREAM_EVENT_TYPES) {
      assert.ok(page.includes("`" + type + "`"), `${path}: ${type}`);
    }
  }
});

test("points event stream links at real headings", async () => {
  let checked = 0;
  for (const path of [
    "webhooks/setup.mdx",
    "mailboxes/index.mdx",
    "developer-tools/mailbox-api/sync.mdx",
    "developer-tools/mailbox-api/live-updates.mdx",
  ]) {
    const page = await readDocsFile(path);
    for (const [, target, anchor] of page.matchAll(
      /[("](\/[a-z0-9/-]+)#([a-z0-9-]+)[)"]/g,
    )) {
      checked += 1;
      const slugs = headingSlugs(
        await readDocsFile(`${target.slice(1)}.mdx`).catch(() =>
          readDocsFile(`${target.slice(1)}/index.mdx`),
        ),
      );
      assert.ok(slugs.includes(anchor), `${path}: ${target}#${anchor}`);
    }
  }
  assert.ok(checked > 0);
});

test("lists the live updates page in the Mailbox API guides", async () => {
  const docsConfig = JSON.parse(await readDocsFile("docs.json"));
  const guides = docsConfig.navigation.tabs
    .find(({ tab }) => tab === "Guides")
    .groups.find(({ group }) => group === "Developer tools")
    .pages.find(({ group }) => group === "Mailbox API guides");
  assert.ok(guides.pages.includes("developer-tools/mailbox-api/live-updates"));
});

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";

test("Postman collections separate team administration from mailbox-scoped requests", async () => {
  await mkdir(resolve(".claude/artifacts/monid-stable-docs"), { recursive: true });
  const output = await mkdtemp(resolve(".claude/artifacts/monid-stable-docs/postman-boundaries-"));
  try {
    execFileSync(process.execPath, ["scripts/emit-postman-collections.mjs", "--output-dir", output]);
    const requests = (items) => items.flatMap((item) =>
      item.request ? [item.request] : requests(item.item ?? []),
    );
    const management = requests(JSON.parse(await readFile(`${output}/sendmux-management.postman_collection.json`)).item);
    const mailbox = requests(JSON.parse(await readFile(`${output}/sendmux-mailbox.postman_collection.json`)).item);
    for (const path of ["mailboxes", "mailbox-send-policies"]) {
      assert.ok(management.some((request) => request.url.path[0] === path), `${path} requires Management authentication`);
      assert.ok(mailbox.every((request) => request.url.path[0] !== path), `${path} must not require a mailbox credential`);
    }
    assert.ok(management.every((request) => request.url.path[0] !== "mailbox"));
    assert.ok(mailbox.every((request) => request.url.path[0] === "mailbox"));
    assert.ok(mailbox.some((request) => request.url.path[1] === "drafts"));
    for (const request of mailbox) {
      assert.notDeepEqual(request.description, {}, `${request.method} /${request.url.path.join("/")} has an empty description`);
    }

    const spec = JSON.parse(await readFile("openapi-app.json"));
    const policies = spec.paths["/mailbox-send-policies/{scope}/{public_id}"];
    const policyRequests = management.filter((request) => request.url.path[0] === "mailbox-send-policies");
    assert.deepEqual(policyRequests.map((request) => request.method).sort(), ["GET", "PUT"]);
    for (const request of policyRequests) {
      const scope = policies[request.method.toLowerCase()].parameters.find((parameter) =>
        parameter.in === "path" && parameter.name === "scope",
      );
      assert.deepEqual(scope.schema.enum.toSorted(), ["mailbox", "team"], `${request.method} policy targets`);
    }
  } finally {
    await rm(output, { recursive: true, force: true });
  }
});

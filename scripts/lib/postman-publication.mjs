const publicCollectionFields = new Set([
  "_postman_previewlanguage", "auth", "bearer", "body", "code", "content", "cookie",
  "description", "disableBodyPruning", "disabled", "event", "header", "host", "info",
  "item", "key", "language", "method", "mode", "name", "options", "path",
  "protocolProfileBehavior", "query", "raw", "request", "response", "schema", "status",
  "type", "url", "value", "variable",
]);

export function describeReadbackDifferences(expected, readback) {
  const differences = [];

  function visit(left, right, path) {
    if (Object.is(left, right)) return;

    const expectedType = valueType(left);
    const readbackType = valueType(right);
    if (expectedType !== readbackType || !["object", "array"].includes(expectedType)) {
      differences.push({
        path: path.length > 256 ? `${path.slice(0, 253)}...` : path,
        expected: expectedType,
        readback: readbackType,
      });
      return;
    }

    for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) {
      if (differences.length >= 20) break;
      const isArrayIndex = expectedType === "array" && /^\d{1,10}$/.test(key);
      const segment = isArrayIndex || publicCollectionFields.has(key) ? key : "[redacted]";
      visit(
        Object.hasOwn(left, key) ? left[key] : undefined,
        Object.hasOwn(right, key) ? right[key] : undefined,
        `${path}/${segment}`,
      );
    }
  }

  visit(expected, readback, "");
  return differences;
}

function valueType(value) {
  if (Array.isArray(value)) return "array";
  if (value === null) return "null";
  return typeof value;
}

export async function publishCollectionsTransactionally({
  publications,
  fetchHostedCollection,
  replaceHostedCollection,
  writeBackup,
  collectionsMatch,
}) {
  const originals = [];
  for (const publication of publications) {
    originals.push({
      mapping: publication.mapping,
      collection: await fetchHostedCollection(publication.mapping),
    });
  }

  await writeBackup({
    schemaVersion: 1,
    createdAt: new Date().toISOString(),
    collections: originals.map(({ mapping, collection }) => ({
      label: mapping.label,
      collectionUid: mapping.collectionUid,
      collection,
    })),
  });

  const originalsByUid = new Map(
    originals.map(({ mapping, collection }) => [
      mapping.collectionUid,
      collection,
    ]),
  );
  const attempted = [];

  try {
    for (const publication of publications) {
      attempted.push(publication);
      await replaceHostedCollection(
        publication.mapping,
        publication.collection,
      );
      const readback = await fetchHostedCollection(publication.mapping);
      if (!collectionsMatch(publication.collection, readback)) {
        throw new Error(
          `Postman readback did not match ${publication.mapping.label}.`,
        );
      }
    }
  } catch (publicationError) {
    const rollbackErrors = [];
    for (const publication of [...attempted].reverse()) {
      const original = originalsByUid.get(publication.mapping.collectionUid);
      try {
        await replaceHostedCollection(publication.mapping, original);
        const readback = await fetchHostedCollection(publication.mapping);
        if (!collectionsMatch(original, readback)) {
          throw new Error(
            `Rollback readback did not match ${publication.mapping.label}.`,
          );
        }
      } catch (rollbackError) {
        rollbackErrors.push({
          label: publication.mapping.label,
          error: rollbackError,
        });
      }
    }

    if (rollbackErrors.length > 0) {
      throw new Error(
        `Postman publication failed and rollback was incomplete for: ${rollbackErrors
          .map(({ label }) => label)
          .join(", ")}.`,
        {
          cause: new AggregateError(
            [publicationError, ...rollbackErrors.map(({ error }) => error)],
            "Postman publication and rollback errors",
          ),
        },
      );
    }

    throw new Error(
      "Postman publication failed; all attempted collections were restored and verified.",
      {
        cause: publicationError,
      },
    );
  }

  return {
    updated: publications.map(({ mapping }) => mapping.label),
    rolledBack: false,
  };
}

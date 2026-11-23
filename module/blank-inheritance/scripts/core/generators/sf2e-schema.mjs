/**
 * sf2e's migration stamp on every Actor and Item we build (the Boss Agent's live finding, 2026-11-23).
 *
 * sf2e records which schema a document is at in `system._migration.version`. Its own compendium documents carry it
 * (`{ version: 0.959, previous: null }` in 1.4.1), and a document made through its Create Actor dialog gets it from
 * `ActorPF2e.createDocuments` -> `migrateActorSource`. But `migrateActorSource` stamps only a source with no `system` at all, or one
 * a migration actually changed: a source that arrives WITH a `system` and without `_migration` meets an empty migration list, and
 * `MigrationRunner.ensureSchemaVersion` returns before stamping (gamesystems/sf2e/sf2e.mjs, `if (t.length === 0) return;`). Every
 * Actor our generators make arrives with a full `system`, so none was ever stamped, and sf2e's world migration listed every one of
 * them as Unmigrated ("Actors 20 / 39, Incomplete"). So we stamp what sf2e would: the Actor, and every embedded Item.
 *
 * SF2E_SCHEMA_VERSION is sf2e's own `MigrationRunnerBase.LATEST_SCHEMA_VERSION`; test/sf2e-schema-stamp.test.mjs reads it from the
 * system's source and fails when an sf2e update moves it, so it is changed here with the system. (A stale stamp would still be
 * right in kind: sf2e would migrate the document from that version, as it does any older document.) Pure: no Foundry.
 */

export const SF2E_SCHEMA_VERSION = 0.959;

const stamp = () => ({ version: SF2E_SCHEMA_VERSION, previous: null });

/** Stamp an Actor's data, and each of its embedded Items, where the stamp is missing. Returns the same object. */
export function stampSf2eSchema(actorData) {
  if (!actorData || typeof actorData !== "object") return actorData;
  actorData.system ??= {};
  if (!Number(actorData.system._migration?.version)) actorData.system._migration = stamp();
  for (const item of actorData.items ?? []) {
    if (!item || typeof item !== "object") continue;
    item.system ??= {};
    if (!Number(item.system._migration?.version)) item.system._migration = stamp();
  }
  return actorData;
}

/**
 * What an Actor already in the world needs so sf2e's migration stops flagging it: the update for the Actor, and one per embedded
 * Item, for each stamp that is missing; null when nothing is. Applied by the world sync through the Document API
 * (foundry/world-sync.mjs, "stamping sf2e's schema version"), so a world whose Actors were made before the fix repairs itself once,
 * at the next GM login, and never touches an Actor that already has its stamp.
 *
 * @param source  the Actor's _source (toObject())
 */
export function schemaRepair(source) {
  if (!source || typeof source !== "object") return null;
  const actorUpdate = Number(source.system?._migration?.version) ? null : { "system._migration": stamp() };
  const itemUpdates = (source.items ?? []).filter((i) => i?._id && !Number(i.system?._migration?.version)).map((i) => ({ _id: i._id, "system._migration": stamp() }));
  return actorUpdate || itemUpdates.length ? { actorUpdate, itemUpdates } : null;
}

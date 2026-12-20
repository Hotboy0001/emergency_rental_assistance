import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import postgres from "postgres";
import { supabasePoolerCa } from "./supabase-pooler-ca";

type DatabaseName = "accounts" | "drafts";
type Operation = (...args: never[]) => unknown;
type Operations<Store> = {
  [Method in keyof Store as Store[Method] extends Operation
    ? Method extends "close" ? never : Method
    : never]: Store[Method] extends (...args: infer Args) => infer Result
    ? (...args: Args) => Promise<Awaited<Result>>
    : never;
};

const maxSnapshotBytes = 512 * 1024;
const maxDatabaseBytes = 8 * 1024 * 1024;
const maxWriteAttempts = 8;
let client: ReturnType<typeof postgres> | undefined;

function connect(url: string) {
  return client ??= postgres(url, {
    max: 2,
    prepare: false,
    connect_timeout: 8,
    idle_timeout: 15,
    ssl: { ca: supabasePoolerCa, rejectUnauthorized: true },
  });
}

export function stagingDatabase() {
  const url = process.env.HB_STAGING_DATABASE_URL;
  return url ? connect(url) : null;
}

async function runStagingOperation<Store extends { close: () => void }>(
  name: DatabaseName,
  open: (filename: string) => Store,
  method: keyof Store,
  args: never[],
  readOnly: boolean,
  url: string,
) {
  const sql = connect(url);
  for (let attempt = 0; attempt < maxWriteAttempts; attempt++) {
    const [snapshot] = await sql.unsafe<{ revision: number; contents: Buffer | null }[]>(
      "select revision, contents from housingbridge_staging.demo_snapshots where name = $1",
      [name],
    );
    if (!snapshot) throw new Error("Missing HousingBridge staging snapshot");

    const directory = await mkdtemp(join(tmpdir(), "hb-staging-"));
    const filename = join(directory, "demo.sqlite");
    try {
      const original = snapshot.contents
        ? gunzipSync(snapshot.contents, { maxOutputLength: maxDatabaseBytes })
        : undefined;
      if (original) await writeFile(filename, original);

      const store = open(filename);
      let result: unknown;
      try {
        const operation = store[method] as Operation;
        result = operation(...args);
      } finally {
        store.close();
      }
      if (readOnly) return result;

      const updated = await readFile(filename);
      if (original?.equals(updated)) return result;
      if (updated.length > maxDatabaseBytes) throw new Error("HousingBridge staging database limit reached");
      const compressed = gzipSync(updated);
      if (compressed.length > maxSnapshotBytes) throw new Error("HousingBridge staging snapshot limit reached");

      // On a competing write, re-run the operation and its guards against the new snapshot.
      const committed = await sql.unsafe(
        "update housingbridge_staging.demo_snapshots set revision = revision + 1, contents = $1::bytea where name = $2 and revision = $3 returning revision",
        [compressed, name, snapshot.revision],
      );
      if (committed.length === 1) return result;
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }
  throw new Error("HousingBridge staging is busy. Retry the operation.");
}

export function createDemoStore<Store extends { close: () => void }>(
  name: DatabaseName,
  open: (filename: string) => Store,
  local: () => Store,
  readMethods: readonly (keyof Operations<Store>)[],
): Operations<Store> {
  const reads = new Set<PropertyKey>(readMethods);
  return new Proxy({} as Operations<Store>, {
    get(_target, method) {
      if (typeof method !== "string" || method === "then" || method === "close") return undefined;
      return async (...args: never[]) => {
        const url = process.env.HB_STAGING_DATABASE_URL;
        if (url) {
          return runStagingOperation(name, open, method as keyof Store, args, reads.has(method), url);
        }
        if (process.env.HB_STAGING_REQUIRED === "1" || process.env.VERCEL === "1") {
          throw new Error("HousingBridge staging database is not configured");
        }
        const operation = local()[method as keyof Store] as Operation;
        return operation(...args);
      };
    },
  });
}

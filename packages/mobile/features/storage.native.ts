import { openDatabaseAsync } from "expo-sqlite";
import type { Ledger } from "./ledger";
let opening: ReturnType<typeof openDatabaseAsync> | undefined;
async function db() {
  if (!opening)
    opening = (async () => {
      const d = await openDatabaseAsync("cash-point.db");
      await d.execAsync(
        "PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS ledgers (scope TEXT PRIMARY KEY NOT NULL, content TEXT NOT NULL)",
      );
      return d;
    })();
  return opening;
}
export async function load(scope: string): Promise<Ledger | undefined> {
  const row = await (
    await db()
  ).getFirstAsync<{ content: string }>("SELECT content FROM ledgers WHERE scope = ?", scope);
  return row ? JSON.parse(row.content) : undefined;
}
export async function store(scope: string, value: Ledger) {
  await (
    await db()
  ).runAsync(
    "INSERT INTO ledgers(scope,content) VALUES(?,?) ON CONFLICT(scope) DO UPDATE SET content=excluded.content",
    scope,
    JSON.stringify(value),
  );
}
export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await load(`@${key}`)) as T | undefined;
}
export async function setMeta<T>(key: string, value: T) {
  await store(`@${key}`, value as Ledger);
}

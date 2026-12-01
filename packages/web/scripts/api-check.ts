import { Database } from "bun:sqlite";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { strict as assert } from "node:assert";
import { randomBytes } from "node:crypto";
const dir = await mkdtemp(join(tmpdir(), "cash-api-test-"));
try {
  const file = join(dir, "test.db");
  const sqlite = new Database(file);
  for (const p of (await readdir("packages/web/drizzle")).filter((x) => x.endsWith(".sql")).sort()) {
    const raw = await Bun.file(`packages/web/drizzle/${p}`).text();
    for (const sql of raw.split("--> statement-breakpoint").filter((x) => x.trim())) sqlite.exec(sql);
  }
  sqlite.close();
  process.env.DATABASE_URL = "file:" + file;
  delete process.env.DATABASE_AUTH_TOKEN;
  process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");
  process.env.WEBSITE_URL = "http://localhost:4200";
  const { default: app } = await import("../src/api/index");
  const { hashPassword } = await import("better-auth/crypto");
  const { user, account } = await import("../src/api/database/schema");
  const { db } = await import("../src/api/database");
  const password = randomBytes(18).toString("base64url");
  for (const id of ["owner-a", "owner-b"]) {
    await db.insert(user).values({ id, name: id, email: id + "@example.org", role: "manager" });
    await db.insert(account).values({ id, userId: id, accountId: id, providerId: "credential", password: await hashPassword(password) });
  }
  async function auth(email: string) {
    const r = await app.request("http://localhost:4200/api/auth/sign-in/email", { method: "POST", headers: {"Content-Type":"application/json", Origin: "http://localhost:4300"}, body: JSON.stringify({ email, password }) });
    assert.equal(r.status, 200, await r.clone().text());
    const token = r.headers.get("set-auth-token");
    assert(token);
    return { token, ...(await r.json()).user };
  }
  const rpc = async (path: string, token?: string, input?: object) => {
    const r = await app.request("http://localhost:4200/api/rpc/" + path, { method: "POST", headers: {"Content-Type":"application/json", ...(token ? { Authorization: "Bearer " + token } : {})}, body: JSON.stringify(input ? { json: input } : {}) });
    return { code: r.status, body: (await r.json()).json };
  };
  for (const route of ["ledgerSync/history", "ledgerSync/pull", "ledgerSync/push", "team/list", "team/create", "team/setActive", "authAudit/list", "reporting/list", "reporting/push"]) assert.equal((await rpc(route)).code, 401, route);
  const a = await auth("owner-a@example.org");
  const b = await auth("owner-b@example.org");
  const added = await rpc("team/create", a.token, { name: "Agent fictif", email: "agent@example.org", password });
  assert.equal(added.code, 200, JSON.stringify(added));
  const agent = await auth("agent@example.org");
  assert.equal(agent.ownerId, "owner-a");
  const activity = await rpc("authAudit/list", a.token);
  assert.equal(activity.code, 200);
  assert.deepEqual(new Set(activity.body.map((x: { actor: string }) => x.actor)), new Set([a.id, agent.id]));
  assert(activity.body.every((x: { action: string }) => x.action === "Connexion"));
  assert.equal((await rpc("authAudit/list", b.token)).body.length, 1);
  assert.equal((await rpc("authAudit/list", agent.token)).code, 403);
  assert.equal((await rpc("team/list", b.token)).body.length, 0);
  assert.equal((await rpc("team/list", agent.token)).code, 403);
  assert.equal((await rpc("ledgerSync/pull", agent.token)).code, 403);
  const content = { accounts: [], entries: [{ id: "e1", kind: "cashIn", account:"cash", amount: 1000, commission: 0, fee: 0, date: new Date().toISOString(), status: "manual", moves: { cash: 1000 }, agent: "owner-a" }], closures: [], rates: [], audit: [], point: "Cash Point", zone: "MG", cashOpening: 0, cashThreshold: 1000, expenseThreshold: 50000, alerts: true };
  const sent = await rpc("ledgerSync/push", a.token, { base: 0, content });
  assert.equal(sent.code, 200, JSON.stringify(sent));
  assert.deepEqual(await rpc("ledgerSync/push", a.token, {base:0, content}), sent);
  assert.equal((await rpc("ledgerSync/push", a.token, { base: 0, content: { ...content, point: "Conflit" } })).code, 409);
  assert.equal((await rpc("ledgerSync/push", a.token, { base: 1, content: { ...content, entries: [] } })).code, 409);
  assert.equal((await rpc("ledgerSync/push", a.token, { base: 1, content: { ...content, sms: "private" } })).code, 400);
  assert.deepEqual((await rpc("ledgerSync/pull", a.token)).body.content.entries, content.entries);
  assert.equal((await rpc("ledgerSync/push", a.token, { base: 1, content: { ...content, cashOpening: 10 } })).code, 409);
  const original = { ...content.entries[0]!, status: "reversed" };
  const reversal = { ...original, id: "r1", kind: "reversal", linked: original.id, originalKind: original.kind, status: "manual", moves: { cash: -1000 } };
  const closure = { id: "c1", date: original.date, day: original.date.slice(0, 10), expected: { cash: 0 }, counted: { cash: 0 } };
  const next = { ...content, entries: [original, reversal], closures: [closure] };
  assert.equal((await rpc("ledgerSync/push", a.token, { base: 1, content: { ...next, entries: [original, reversal, { ...reversal, id: "r2" }] } })).code, 409);
  assert.equal((await rpc("ledgerSync/push", a.token, { base: 1, content: { ...next, entries: [original] } })).code, 409);
  assert.equal((await rpc("ledgerSync/push", a.token, { base: 1, content: next })).code, 200);
  assert.equal((await rpc("ledgerSync/push", a.token, { base: 2, content: { ...next, closures: [{ ...closure, counted: { cash: 10 } }] } })).code, 409);
  assert.equal((await rpc("ledgerSync/push", a.token, { base: 2, content: { ...next, closures: [] } })).code, 409);
  assert.equal((await rpc("ledgerSync/push", a.token, { base: 2, content: { ...next, closures: [{ ...closure, reopened: true }] } })).code, 200);
  assert.equal((await rpc("ledgerSync/pull", b.token)).body, null);
  assert.equal((await rpc("team/setActive", b.token, { id: agent.id, active:false })).code, 404);
  assert.equal((await rpc("team/setActive", a.token, { id: agent.id, active:false })).code, 200);
  assert.equal((await rpc("team/list", agent.token)).code, 401);
  console.log("API: sessions, droits, séparation, reprise idempotente, écrasement refusé, restauration et suspension vérifiés.");
} finally { await rm(dir, { recursive: true, force: true }); }

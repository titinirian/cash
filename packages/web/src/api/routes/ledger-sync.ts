import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { manager } from "../middleware/auth";
import { db } from "../database";
import { ledgerRevision as table } from "../database/schema";
const id = z.string().regex(/^[\w-]{1,100}$/).refine((x) => !["__proto__", "constructor", "prototype"].includes(x));
const short = z.string().max(120);
const stamp = z.iso.datetime({ local: true, offset: true });
const money = z.number().int().min(-999999999999).max(999999999999);
const natural = money.min(0);
const amounts = z.record(id, money);
const provider = z.enum(["mvola", "orange", "airtel", "2toi", "speed"]);
const kind = z.enum(["deposit", "withdrawal", "transfer", "expense", "eCredit", "eDebit", "cashIn", "cashOut", "reversal"]);
const entry = z.object({
  id, kind, account: id, target: id.optional(), amount: natural.positive(),
  commission: natural, fee: natural, date: stamp, status: z.enum(["confirmed", "pending", "review", "manual", "reversed"]), moves: amounts, agent: short,
  authorId: id.optional(), linked: id.optional(), category: short.optional(), originalKind: kind.optional(),
}).strict();
export const registerContent = z.object({
  accounts: z.array(z.object({ id, provider, name: short, opening: natural, observed: natural.optional(), reported: natural.optional(), threshold: natural, active: z.boolean().optional() }).strict()).max(100),
  entries: z.array(entry).max(15000),
  closures: z.array(z.object({ id, day: z.iso.date(), date: stamp, expected: amounts, counted: amounts, reopened: z.boolean().optional() }).strict()).max(15000),
  rates: z.array(z.object({ provider, kind: z.enum(["deposit", "withdrawal"]), min: natural, max: natural, bps: z.number().int().min(0).max(10000) }).strict()).max(1000),
  audit: z.array(z.object({ id, label: short, date: stamp, agent: short }).strict()).max(35000),
  point: short, zone: short, cashOpening: natural, cashThreshold: natural, expenseThreshold: natural, alerts: z.boolean(), categories: z.array(short).max(30).optional(),
}).strict();
export type Register = z.infer<typeof registerContent>;
const posted = new Set(["confirmed", "manual", "reversed"]);
function canonical(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(canonical);
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([k,v]) => [k, canonical(v)]));
  return x;
}
const encode = (x: unknown) => JSON.stringify(canonical(x));
function validHistory(before: Register | undefined, after: Register) {
  const entries = new Map(after.entries.map((e) => [e.id, e]));
  const audits = new Map(after.audit.map((e) => [e.id, e]));
  const accounts = new Map(after.accounts.map((a) => [a.id, a]));
  const closures = new Map(after.closures.map((c) => [c.id, c]));
  if (entries.size !== after.entries.length || audits.size !== after.audit.length || accounts.size !== after.accounts.length || closures.size !== after.closures.length || accounts.has("cash")) return false;
  const finalDays = after.closures.filter((c) => !c.reopened).map((c) => c.day);
  if (new Set(finalDays).size !== finalDays.length) return false;
  const reversals = new Set<string>();
  for (const r of after.entries) {
    if (r.kind !== "reversal") continue;
    const x = r.linked ? entries.get(r.linked) : undefined;
    if (!x || x.kind === "reversal" || x.status !== "reversed" || r.status !== "manual" || reversals.has(x.id) ||
      r.originalKind !== x.kind || r.account !== x.account || r.target !== x.target || r.amount !== x.amount || r.fee !== x.fee || r.commission !== x.commission ||
      encode(r.moves) !== encode(Object.fromEntries(Object.entries(x.moves).map(([k, v]) => [k, -v])))) return false;
    reversals.add(x.id);
  }
  if (after.entries.some((e) => e.status === "reversed" && !reversals.has(e.id))) return false;
  if (!before) return true;
  if ((before.entries.length || before.closures.length) && before.cashOpening !== after.cashOpening) return false;
  if (before.accounts.some((a) => accounts.get(a.id)?.opening !== a.opening || accounts.get(a.id)?.provider !== a.provider)) return false;
  if (before.closures.some((c) => {
    const next = closures.get(c.id);
    return !next || (encode(c) !== encode(next) && (c.reopened || next.reopened !== true || encode({ ...c, reopened: true }) !== encode(next)));
  })) return false;
  if (before.audit.some((x) => encode(x) !== encode(audits.get(x.id)))) return false;
  return before.entries.every((x) => {
    const next = entries.get(x.id);
    if (!next) return false;
    if (!posted.has(x.status)) return true;
    if (x.status === next.status) return encode(x) === encode(next);
    return next.status === "reversed" && x.status !== "reversed" && encode({ ...x, status: next.status }) === encode(next) && reversals.has(x.id);
  });
}
export const latestRevision = (owner: string) => db.select().from(table).where(eq(table.owner, owner)).orderBy(desc(table.base)).limit(1).then((r) => r[0]);
export const ledgerSync = {
  history: manager.handler(({ context }) => db.select({ base: table.base, count: table.count, date: table.createdAt }).from(table).where(eq(table.owner, context.user.id)).orderBy(desc(table.base)).limit(20)),
  pull: manager.handler(async ({ context }) => {
    const row = await latestRevision(context.user.id);
    return row ? { version: row.base + 1, content: registerContent.parse(JSON.parse(row.content)) } : null;
  }),
  push: manager.input(z.object({ base: z.number().int().nonnegative(), content: registerContent })).handler(async ({ context, input }) => {
    return appendRevision(context.user.id, input);
  }),
};

export async function appendRevision(owner: string, input: { base: number; content: Register }) {
  const body = encode(input.content);
  if (body.length > 1_500_000) throw new ORPCError("PAYLOAD_TOO_LARGE");
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body)));
  const digest = Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join("");
  const read = () => db.select().from(table).where(and(eq(table.owner, owner), eq(table.base, input.base))).limit(1).then((r) => r[0]);
  const echo = (row: { digest: string; base: number }) => {
    if (row.digest !== digest) throw new ORPCError("CONFLICT", { message: "Révision distante différente. Aucune donnée n’a été écrasée." });
    return { version: row.base + 1, digest };
  };
  const existing = await read();
  if (existing) return echo(existing);
  const prev = await latestRevision(owner);
  if ((prev ? prev.base + 1 : 0) !== input.base) throw new ORPCError("CONFLICT");
  if (!validHistory(prev ? registerContent.parse(JSON.parse(prev.content)) : undefined, input.content)) throw new ORPCError("CONFLICT", { message: "L’historique financier ne peut pas être réécrit." });
  await db.insert(table).values({ owner, base: input.base, digest, content: body, count: input.content.entries.length, createdAt: Date.now() }).onConflictDoNothing();
  const after = await read();
  if (!after) throw new ORPCError("INTERNAL_SERVER_ERROR");
  return echo(after);
}

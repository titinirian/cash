import { z } from "zod";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { authed, manager } from "../middleware/auth";
import { db } from "../database";
import { cashPoint, ledgerRevision, pointAssignment as a, user } from "../database/schema";
import { appendRevision, latestRevision, registerContent } from "./ledger-sync";

const uuid = z.uuid();
const agent = authed.use(({ context, next }) => {
  if (context.user.role !== "agent" || !context.user.ownerId) throw new ORPCError("FORBIDDEN");
  return next();
});
const scope = (id: string) => `assignment:${id}`;
const shape = { id: a.id, pointId: a.point, point: cashPoint.name, zone: cashPoint.zone, agentId: a.agent, startedAt: a.startedAt, endedAt: a.endedAt };
const assignments = () => db.select({ ...shape, agent: user.name, role: user.role }).from(a)
  .innerJoin(cashPoint, and(eq(a.point, cashPoint.id), eq(a.owner, cashPoint.owner)))
  .innerJoin(user, and(eq(a.agent, user.id), eq(a.owner, user.ownerId)));
const read = async (id: string) => {
  const row = await latestRevision(scope(id));
  return row ? { version: row.base + 1, at: row.createdAt, content: registerContent.parse(JSON.parse(row.content)) } : null;
};
export const supervision = {
  points: manager.handler(({ context }) => db.select({ id: cashPoint.id, name: cashPoint.name, zone: cashPoint.zone }).from(cashPoint).where(eq(cashPoint.owner, context.user.id)).orderBy(cashPoint.name)),
  createPoint: manager.input(z.object({ name: z.string().trim().min(2).max(80), zone: z.string().trim().min(2).max(80) })).handler(async ({ input, context }) => {
    const id = crypto.randomUUID();
    await db.insert(cashPoint).values({ id, owner: context.user.id, name: input.name, zone: input.zone });
    return { id };
  }),
  assign: manager.input(z.object({ agentId: uuid, pointId: uuid })).handler(async ({ input, context }) => {
    const owner = context.user.id;
    const member = and(eq(user.id, input.agentId), eq(user.ownerId, owner));
    const point = and(eq(cashPoint.id, input.pointId), eq(cashPoint.owner, owner));
    const active = and(eq(a.owner, owner), eq(a.agent, input.agentId), isNull(a.endedAt));
    const [pointRow] = await db.select({ id: cashPoint.id }).from(cashPoint).where(point).limit(1);
    const [memberRow] = await db.select({ id: user.id }).from(user).where(member).limit(1);
    if (!pointRow || !memberRow) throw new ORPCError("NOT_FOUND");
    const [previous] = await db.select().from(a).where(active).limit(1);
    if (previous?.point === input.pointId) return { id: previous.id };
    const id = crypto.randomUUID();
    const now = Date.now();
    await db.batch([
      db.update(a).set({ endedAt: now }).where(active),
      db.insert(a).values({ id, owner, agent: input.agentId, point: input.pointId, startedAt: now }),
    ]);
    return { id };
  }),
  current: agent.handler(async ({ context }) => {
    const [row] = await assignments().where(and(eq(a.owner, context.user.ownerId!), eq(a.agent, context.user.id), isNull(a.endedAt))).limit(1);
    return row ?? null;
  }),
  push: agent.input(z.object({ assignmentId: uuid, base: z.number().int().nonnegative(), content: registerContent })).handler(async ({ input, context }) => {
    // A late upload belongs to the old assignment, never to the new point.
    const [row] = await assignments().where(and(eq(a.id, input.assignmentId), eq(a.owner, context.user.ownerId!), eq(a.agent, context.user.id))).limit(1);
    if (!row) throw new ORPCError("NOT_FOUND");
    const content = { ...input.content, point: row.point, zone: row.zone,
      entries: input.content.entries.map((e) => ({ ...e, agent: row.agent, authorId: row.agentId })),
      audit: input.content.audit.map((e) => ({ ...e, agent: row.agent })),
    };
    return appendRevision(scope(row.id), { base: input.base, content });
  }),
  list: manager.input(z.object({ pointId: uuid.optional(), agentId: uuid.optional(), archived: z.boolean().default(false), offset: z.number().int().min(0).default(0) })).handler(async ({ input, context }) => {
    const rows = await db.select({ ...shape, agent: user.name, role: user.role,
      syncedAt: sql<number | null>`(select ${ledgerRevision.createdAt} from ${ledgerRevision} where ${ledgerRevision.owner} = 'assignment:' || ${a.id} order by ${ledgerRevision.base} desc limit 1)`,
    }).from(a)
      .innerJoin(cashPoint, and(eq(cashPoint.id, a.point), eq(cashPoint.owner, a.owner)))
      .innerJoin(user, and(eq(user.id, a.agent), eq(user.ownerId, a.owner)))
      .where(and(eq(a.owner, context.user.id), input.pointId ? eq(a.point, input.pointId) : undefined, input.agentId ? eq(a.agent, input.agentId) : undefined, input.archived ? undefined : isNull(a.endedAt)))
      .orderBy(desc(a.startedAt), a.id).limit(31).offset(input.offset);
    return { rows: rows.slice(0, 30), more: rows.length > 30 };
  }),
  totals: manager.input(z.object({ pointId: uuid.optional(), agentId: uuid.optional() })).handler(async ({ input, context }) => {
    const rows = await db.select({ role: user.role,
      snapshot: sql<string | null>`(select ${ledgerRevision.content} from ${ledgerRevision} where ${ledgerRevision.owner} = 'assignment:' || ${a.id} order by ${ledgerRevision.base} desc limit 1)`,
    }).from(a).innerJoin(user, and(eq(a.agent, user.id), eq(a.owner, user.ownerId)))
      .where(and(eq(a.owner, context.user.id), isNull(a.endedAt), input.pointId ? eq(a.point, input.pointId) : undefined, input.agentId ? eq(a.agent, input.agentId) : undefined));
    let cash = 0, electronic = 0, checks = 0, commissions = 0, synced = 0;
    for (const row of rows) {
      if (!row.snapshot) continue;
      synced++;
      const l = registerContent.parse(JSON.parse(row.snapshot));
      const balances = new Map(l.accounts.map((account) => [account.id, account.opening]));
      balances.set("cash", l.cashOpening);
      for (const e of l.entries) {
        if (e.status === "review" || e.status === "pending") { checks++; continue; }
        for (const [id, amount] of Object.entries(e.moves)) if (balances.has(id)) balances.set(id, balances.get(id)! + amount);
        commissions += e.commission * (e.kind === "reversal" ? -1 : 1);
      }
      cash += balances.get("cash")!;
      electronic += l.accounts.reduce((sum, account) => sum + balances.get(account.id)!, 0);
    }
    return { cash, electronic, checks, commissions, synced, total: rows.length };
  }),
  detail: manager.input(z.object({ assignmentId: uuid })).handler(async ({ input, context }) => {
    const [row] = await assignments().where(and(eq(a.owner, context.user.id), eq(a.id, input.assignmentId))).limit(1);
    if (!row) throw new ORPCError("NOT_FOUND");
    return read(row.id);
  }),
};

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { ORPCError } from "@orpc/server";
import { manager } from "../middleware/auth";
import { db } from "../database";
import { account, user, session } from "../database/schema";
const select = { id: user.id, name: user.name, email: user.email, role: user.role };
export const team = {
  list: manager.handler(({ context }) => db.select(select).from(user).where(eq(user.ownerId, context.user.id)).limit(100)),
  create: manager.input(z.object({ name: z.string().trim().min(2).max(80), email: z.email().max(120).transform((x) => x.toLowerCase()), password: z.string().min(12).max(128) })).handler(async ({ input, context }) => {
    const ownerId = context.user.id;
    const email = input.email;
    if (await db.query.user.findFirst({ where: eq(user.email, email) })) throw new ORPCError("CONFLICT", { message: "Adresse déjà utilisée." });
    const id = crypto.randomUUID();
    const now = new Date();
    try {
      await db.batch([
        db.insert(user).values({ id, name: input.name, email, role: "agent", ownerId, createdAt: now, updatedAt: now }),
        db.insert(account).values({ id: crypto.randomUUID(), accountId: id, userId: id, providerId: "credential", password: await hashPassword(input.password), createdAt: now, updatedAt: now }),
      ]);
    } catch {
      if (await db.query.user.findFirst({ where: eq(user.email, email) })) throw new ORPCError("CONFLICT", { message: "Adresse déjà utilisée." });
      throw new ORPCError("INTERNAL_SERVER_ERROR");
    }
    return { id };
  }),
  setActive: manager.input(z.object({ id: z.uuid(), active: z.boolean() })).handler(async ({ input, context }) => {
    const filter = and(eq(user.id, input.id), eq(user.ownerId, context.user.id));
    if (!await db.query.user.findFirst({ where: filter })) throw new ORPCError("NOT_FOUND");
    await db.batch([
      db.update(user).set({ role: input.active ? "agent" : "disabled", updatedAt: new Date() }).where(filter),
      db.delete(session).where(eq(session.userId, input.id)),
    ]);
    return { ok: true };
  }),
};

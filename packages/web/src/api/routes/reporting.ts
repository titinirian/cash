import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { manager } from "../middleware/auth";
import { db } from "../database";
import { reporting as table } from "../database/schema";
const sum = z.number().int().min(-999999999999).max(999999999999);
const payload = z
  .object({
    day: z.iso.date(),
    posted: z.number().int().nonnegative().max(1000000),
    deposits: sum,
    withdrawals: sum,
    commissions: sum,
    expenses: sum,
    fees: sum,
  })
  .strict();
export const reporting = {
  list: manager.handler(({ context }) =>
    db
      .select({ day: table.day, posted: table.posted, sentAt: table.sentAt })
      .from(table)
      .where(eq(table.owner, context.user.id))
      .orderBy(desc(table.sentAt))
      .limit(25),
  ),
  push: manager.input(payload).handler(async ({ input, context }) => {
    const owner = context.user.id;
    const { day, posted, deposits, withdrawals, commissions, expenses, fees } = input;
    const bytes = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(
        JSON.stringify([day, posted, deposits, withdrawals, commissions, expenses, fees]),
      ),
    );
    const key = Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
    await db
      .insert(table)
      .values({
        owner,
        key,
        day,
        posted,
        deposits,
        withdrawals,
        commissions,
        expenses,
        fees,
        sentAt: Date.now(),
      })
      .onConflictDoNothing();
    const row = await db.query.reporting.findFirst({
      where: and(eq(table.owner, owner), eq(table.key, key)),
    });
    if (!row) throw new ORPCError("INTERNAL_SERVER_ERROR");
    return { id: key, sentAt: row.sentAt };
  }),
};

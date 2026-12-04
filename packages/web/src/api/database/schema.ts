import { sql } from "drizzle-orm";
import { sqliteTable, text, integer, primaryKey, index, uniqueIndex } from "drizzle-orm/sqlite-core";
export * from "./auth-schema";
// Daily reporting snapshots, not a remote transaction ledger. Append-only.
export const reporting = sqliteTable(
  "reporting",
  {
    owner: text("owner").notNull(),
    key: text("key").notNull(),
    day: text("day").notNull(),
    posted: integer("posted").notNull(),
    deposits: integer("deposits").notNull(),
    withdrawals: integer("withdrawals").notNull(),
    commissions: integer("commissions").notNull(),
    expenses: integer("expenses").notNull(),
    fees: integer("fees").notNull(),
    sentAt: integer("sent_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.owner, t.key] })],
);

// Immutable revisions. One successor per base version prevents concurrent overwrites.
export const ledgerRevision = sqliteTable("ledger_revision", {
  owner: text("owner").notNull(),
  base: integer("base").notNull(),
  digest: text("digest").notNull(),
  content: text("content").notNull(),
  count: integer("count").notNull(),
  createdAt: integer("created_at").notNull(),
}, (t) => [primaryKey({ columns: [t.owner, t.base] })]);

export const authEvent = sqliteTable("auth_event", {
  id: text("id").primaryKey(),
  owner: text("owner").notNull(),
  actor: text("actor").notNull(),
  action: text("action").notNull(),
  date: integer("date").notNull(),
});

export const cashPoint = sqliteTable("cash_point", {
  id: text("id").primaryKey().notNull(),
  owner: text("owner").notNull(),
  name: text("name").notNull(),
  zone: text("zone").notNull(),
}, (t) => [index("cash_point_owner").on(t.owner)]);

// A fresh assignment owns a fresh ledger, even when returning to a former point.
export const pointAssignment = sqliteTable("point_assignment", {
  id: text("id").primaryKey().notNull(),
  owner: text("owner").notNull(),
  agent: text("agent").notNull(),
  point: text("point").notNull().references(() => cashPoint.id),
  startedAt: integer("started_at").notNull(),
  endedAt: integer("ended_at"),
}, (t) => [index("point_assignment_owner_point").on(t.owner, t.point), uniqueIndex("point_assignment_active_agent").on(t.agent).where(sql`${t.endedAt} is null`)]);

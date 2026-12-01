import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core";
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

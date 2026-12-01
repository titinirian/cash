import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
import { db } from "../src/api/database";
import { account, user } from "../src/api/database/schema";

const [mail, display, role] = Bun.argv.slice(2);
const email = z.email().parse(mail?.trim().toLowerCase());
const name = z.string().trim().min(2).max(80).parse(display);
const access = z.enum(["agent", "manager"]).parse(role);
const password = z.string().min(12).max(128).parse(process.env.CASH_POINT_INITIAL_PASSWORD);
const id = crypto.randomUUID();
const now = new Date();
await db.batch([
  db
    .insert(user)
    .values({
      id,
      email,
      name,
      role: access,
      emailVerified: false,
      createdAt: now,
      updatedAt: now,
    }),
  db
    .insert(account)
    .values({
      id: crypto.randomUUID(),
      accountId: id,
      providerId: "credential",
      userId: id,
      password: await hashPassword(password),
      createdAt: now,
      updatedAt: now,
    }),
]);
console.log(`Compte créé : ${email} (${access})`);

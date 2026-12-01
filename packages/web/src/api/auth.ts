import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer } from "better-auth/plugins";
import { expo } from "@better-auth/expo";
import { db } from "./database";
const secret = process.env.BETTER_AUTH_SECRET;
if (!secret) throw new Error("BETTER_AUTH_SECRET manquant");
const trusted = new Set<string>();
if (process.env.WEBSITE_URL) trusted.add(new URL(process.env.WEBSITE_URL).origin);
if (process.env.NODE_ENV !== "production") {
  trusted.add("http://localhost:4300");
  trusted.add("http://localhost:4200");
  trusted.add("http://127.0.0.1:4300");
}
const id = process.env.APPLICATION_ID;
if (id) {
  trusted.add(`runable-${id}://`);
  trusted.add(`https://${id}-preview-4300.runable.site`);
}
export const auth = betterAuth({
  basePath: "/api/auth",
  baseURL: process.env.WEBSITE_URL,
  secret,
  database: drizzleAdapter(db, { provider: "sqlite" }),
  emailAndPassword: { enabled: true, disableSignUp: true },
  user: { additionalFields: { role: { type: "string", defaultValue: "agent", input: false }, ownerId: { type: "string", required: false, input: false } } },
  trustedOrigins: [...trusted],
  plugins: [bearer(), expo()],
  session: { expiresIn: 60 * 60 * 12, updateAge: 60 * 60 },
  rateLimit: {
    enabled: true,
    storage: "database",
    customRules: { "/sign-in/email": { window: 300, max: 5 } },
  },
});

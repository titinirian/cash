import { desc, eq } from "drizzle-orm";
import { auth } from "../auth";
import { db } from "../database";
import { authEvent } from "../database/schema";
import { manager } from "../middleware/auth";

export const authAudit = {
  list: manager.handler(({ context }) => db.select({ id: authEvent.id, action: authEvent.action, date: authEvent.date, actor: authEvent.actor })
    .from(authEvent).where(eq(authEvent.owner, context.user.id)).orderBy(desc(authEvent.date)).limit(40)),
};
export async function auditedAuth(request: Request) {
  const path = new URL(request.url).pathname;
  const signin = request.method === "POST" && path === "/api/auth/sign-in/email";
  const signout = request.method === "POST" && path === "/api/auth/sign-out";
  if (!signin && !signout) return auth.handler(request);
  const previous = signout ? await auth.api.getSession({ headers: request.headers }).catch(() => null) : null;
  const response = await auth.handler(request);
  try {
    const actor = signin && response.ok ? (await response.clone().json()).user : previous?.user;
    if (actor?.id || response.status === 429) {
      await db.insert(authEvent).values({
        id: crypto.randomUUID(), owner: actor ? actor.ownerId || actor.id : "", actor: actor?.id ?? "",
        action: response.status === 429 ? "Connexion limitée" : signin ? "Connexion" : response.ok ? "Déconnexion" : "Échec de déconnexion", date: Date.now(),
      });
    }
  } catch { console.error("Journal d’authentification indisponible"); }
  return response;
}

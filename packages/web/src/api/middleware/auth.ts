import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { auth } from "../auth";
export const authed = base.use(async ({ context, next }) => {
  const session = await auth.api.getSession({ headers: context.headers });
  if (!session || session.user.role === "disabled") throw new ORPCError("UNAUTHORIZED");
  return next({ context: { user: session.user } });
});
export const manager = authed.use(({ context, next }) => {
  if (context.user.role !== "manager") throw new ORPCError("FORBIDDEN");
  return next();
});

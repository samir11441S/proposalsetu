import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { ROLES, type Role, type Session } from "./types";

const COOKIE = "ps_role";
const HOURS = 12;
let devSecret: string | undefined;
function secret() {
  const s = process.env.APP_SECRET;
  if (s) return s;
  if (process.env.VERCEL_ENV === "production") throw new Error("APP_SECRET is not set");
  return (devSecret ??= randomBytes(32).toString("hex"));
}
export const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");
export function verify(data: string, sig: string) {
  const a = Buffer.from(sign(data)), b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}
/** Demo people. The role decides what a request may do, the actor decides who prepared an item. */
export const ACTORS: Record<Role, string> = { Officer: "demo-officer", Finance: "demo-finance", Approver: "demo-approver" };

export function roleCookie(role: Role) {
  const body = Buffer.from(JSON.stringify({ role, actor: ACTORS[role], exp: Date.now() + HOURS * 3600e3 })).toString("base64url");
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE}=${body}.${sign(body)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${HOURS * 3600}${secure}`;
}
/** A visitor with no cookie, a changed cookie or an old cookie is treated as an Officer, the role with the fewest rights. */
export function readSession(req: Request): Session {
  const guest: Session = { role: "Officer", actor: ACTORS.Officer };
  const raw = req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const [body, sig] = raw?.split(".") ?? [];
  if (!body || !sig || !verify(body, sig)) return guest;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as { role: Role; actor: string; exp: number };
    return ROLES.includes(p.role) && p.exp > Date.now() ? { role: p.role, actor: p.actor } : guest;
  } catch { return guest; }
}

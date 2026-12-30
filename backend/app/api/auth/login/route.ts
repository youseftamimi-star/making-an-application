import { z } from "zod";
import { getDb } from "@/db";
import { body, handler } from "@/server/api";
import { AppError } from "@/server/errors";
import { rateLimit } from "@/server/rateLimit";
import { createSession } from "@/server/session";
import { checkLogin } from "@/server/staff";

export const POST = handler(async (req: Request) => {
  const { username, password, role } = await body(
    req,
    z.object({
      username: z.string().min(1).max(40),
      password: z.string().min(1).max(200),
      role: z.enum(["owner", "employee"]).optional(), // the account picked on the login screen
    }),
  );
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`login:ip:${ip}`, 30, 15 * 60_000) || !rateLimit(`login:u:${username.toLowerCase()}`, 10, 15 * 60_000)) {
    throw new AppError("RATE_LIMITED");
  }
  const u = await checkLogin(getDb(), username, password);
  // Only after the password is right, so this never reveals who works here.
  if (role && u.role !== role) throw new AppError("FORBIDDEN", { reason: "wrong_account" });
  await createSession(u.id);
  return { ok: true };
});

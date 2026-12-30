import { z } from "zod";
import { getDb } from "@/db";
import { body, handler, zPin } from "@/server/api";
import { requireUser } from "@/server/session";
import { setLoginCode, setStaffActive } from "@/server/staff";

export const PATCH = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const actor = await requireUser("owner");
  const { id } = await ctx.params;
  const input = await body(req, z.union([z.object({ active: z.boolean() }), z.object({ loginCode: zPin })]));
  if ("loginCode" in input) return setLoginCode(getDb(), actor, id, input.loginCode);
  return setStaffActive(getDb(), actor, id, input.active);
});

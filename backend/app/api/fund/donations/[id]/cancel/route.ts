import { z } from "zod";
import { getDb } from "@/db";
import { handler } from "@/server/api";
import { AppError } from "@/server/errors";
import { cancelDonation } from "@/server/ledger";
import { requireUser } from "@/server/session";

export const POST = handler(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const actor = await requireUser("owner");
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) throw new AppError("NOT_FOUND");
  return cancelDonation(getDb(), actor, id);
});

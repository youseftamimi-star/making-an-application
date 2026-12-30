import { z } from "zod";
import { getDb } from "@/db";
import { body, handler, zPin } from "@/server/api";
import { donateToFund } from "@/server/ledger";
import { requireUser } from "@/server/session";

export const POST = handler(async (req: Request) => {
  const actor = await requireUser("owner");
  const input = await body(
    req,
    z.object({ phone: z.string().min(9).max(20), pin: zPin, amount: z.number().int().positive().max(10_000_000) }),
  );
  return donateToFund(getDb(), actor, input);
});

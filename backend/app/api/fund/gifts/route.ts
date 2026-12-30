import { z } from "zod";
import { getDb } from "@/db";
import { body, handler, zManagerPin } from "@/server/api";
import { giveFromFund } from "@/server/ledger";
import { requireUser } from "@/server/session";

export const POST = handler(async (req: Request) => {
  const actor = await requireUser("owner");
  const input = await body(
    req,
    z.object({ customerId: z.uuid(), amount: z.number().int().positive().max(10_000_000), managerPin: zManagerPin }),
  );
  const t = await giveFromFund(getDb(), actor, input);
  return { id: t.id, balanceAfter: t.balanceAfter };
});

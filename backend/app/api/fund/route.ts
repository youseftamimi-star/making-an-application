import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { donations, stores, transactions } from "@/db/schema";
import { handler } from "@/server/api";
import { requireUser } from "@/server/session";

/** Fund balance and movements. No donor and no recipient here: a donor may be looking at this screen. */
export const GET = handler(async () => {
  const actor = await requireUser("owner");
  const db = getDb();
  const [[store], ins, outs] = await Promise.all([
    db.select({ balance: stores.fundBalance }).from(stores).where(eq(stores.id, actor.storeId)),
    db
      .select({ id: donations.id, amount: donations.amount, status: donations.status, createdAt: donations.createdAt })
      .from(donations)
      .where(eq(donations.storeId, actor.storeId))
      .orderBy(desc(donations.createdAt))
      .limit(50),
    db
      .select({ id: transactions.id, amount: transactions.amount, status: transactions.status, createdAt: transactions.createdAt })
      .from(transactions)
      .where(and(eq(transactions.storeId, actor.storeId), eq(transactions.fromFund, true)))
      .orderBy(desc(transactions.createdAt))
      .limit(50),
  ]);
  const moves = [
    ...ins.map((d) => ({ ...d, kind: "donation" as const })),
    ...outs.map((t) => ({ ...t, kind: "gift" as const })),
  ]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 50);
  return { balance: store.balance, moves };
});

import { and, eq, isNotNull, sql } from "drizzle-orm";
import type { DB } from "@/db";
import { staffUsers, stores } from "@/db/schema";
import { AppError } from "./errors";
import { audit } from "./audit";
import { hashSecret, verifySecret } from "./hash";
import { isBlocked, recordFailure, refundFailure } from "./rateLimit";
import type { Actor } from "./ledger";

export async function isSetUp(db: DB) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(stores);
  return r.n > 0;
}

/** First run only: creates the store and its owner. */
export async function setupStore(
  db: DB,
  input: { storeName: string; ownerName: string; username: string; password: string; managerPin: string; loginCode?: string },
) {
  const passwordHash = await hashSecret(input.password);
  const managerPinHash = await hashSecret(input.managerPin);
  if (input.loginCode && input.loginCode === input.managerPin) throw new AppError("LOGIN_CODE_TAKEN", { reason: "same_as_manager_pin" });
  const loginCodeHash = input.loginCode ? await hashSecret(input.loginCode) : null;
  return db.transaction(async (tx) => {
    await tx.execute(sql`lock table stores in exclusive mode`);
    const [r] = await tx.select({ n: sql<number>`count(*)::int` }).from(stores);
    if (r.n > 0) throw new AppError("ALREADY_SET_UP");
    const [store] = await tx.insert(stores).values({ name: input.storeName.trim() }).returning();
    const [owner] = await tx
      .insert(staffUsers)
      .values({
        storeId: store.id,
        name: input.ownerName.trim(),
        username: input.username.trim().toLowerCase(),
        passwordHash,
        managerPinHash,
        loginCodeHash,
        role: "owner",
      })
      .returning();
    await audit(tx, { storeId: store.id, staffUserId: owner.id, action: "store_setup" });
    return owner;
  });
}

export async function checkLogin(db: DB, username: string, password: string) {
  const [u] = await db
    .select()
    .from(staffUsers)
    .where(and(sql`lower(${staffUsers.username}) = ${username.trim().toLowerCase()}`, eq(staffUsers.active, true)));
  // Always run a hash check so timing doesn't reveal whether the username exists.
  const ok = await verifySecret(u?.passwordHash ?? "$argon2id$v=19$m=19456,t=2,p=1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", password);
  if (!u || !ok) throw new AppError("BAD_CREDENTIALS");
  return u;
}

const CODE_MAX_FAILURES = 10;
const CODE_WINDOW_MS = 60 * 60_000;

/**
 * Login screen: the picked account (role) + a 4-digit code, no username.
 * Only 10,000 codes exist, so wrong tries are limited per role for everyone together (an IP is easy to change).
 * When the limit is hit, username + password still works.
 */
export async function checkLoginCode(db: DB, role: Actor["role"], code: string) {
  const key = `login-code:${role}`;
  if (isBlocked(key, CODE_MAX_FAILURES)) throw new AppError("RATE_LIMITED", { reason: "login_code" });
  recordFailure(key, CODE_WINDOW_MS); // counted before the slow check, so parallel guesses can't slip through
  const staff = await db
    .select()
    .from(staffUsers)
    .where(and(eq(staffUsers.role, role), eq(staffUsers.active, true), isNotNull(staffUsers.loginCodeHash)));
  for (const u of staff) {
    if (await verifySecret(u.loginCodeHash!, code)) {
      refundFailure(key);
      return u;
    }
  }
  throw new AppError("BAD_CREDENTIALS", { reason: "login_code" });
}

/** Two people with the same role can't share a code: the code alone says who is signing in. */
async function assertCodeFree(tx: Pick<DB, "select">, actor: Actor, role: Actor["role"], code: string, exceptId?: string) {
  await tx.select({ id: stores.id }).from(stores).where(eq(stores.id, actor.storeId)).for("update");
  const staff = await tx
    .select()
    .from(staffUsers)
    .where(and(eq(staffUsers.storeId, actor.storeId), eq(staffUsers.role, role)));
  for (const u of staff) {
    if (u.id !== exceptId && u.loginCodeHash && (await verifySecret(u.loginCodeHash, code))) throw new AppError("LOGIN_CODE_TAKEN");
    // The owner code is typed on employees' devices, so it must not open the owner's account.
    if (u.managerPinHash && (await verifySecret(u.managerPinHash, code))) {
      throw new AppError("LOGIN_CODE_TAKEN", { reason: "same_as_manager_pin" });
    }
  }
}

export async function setLoginCode(db: DB, actor: Actor, staffId: string, code: string) {
  if (actor.role !== "owner") throw new AppError("FORBIDDEN");
  const loginCodeHash = await hashSecret(code);
  return db.transaction(async (tx) => {
    const [u] = await tx
      .select()
      .from(staffUsers)
      .where(and(eq(staffUsers.id, staffId), eq(staffUsers.storeId, actor.storeId)));
    if (!u) throw new AppError("NOT_FOUND");
    await assertCodeFree(tx, actor, u.role, code, u.id);
    await tx.update(staffUsers).set({ loginCodeHash }).where(eq(staffUsers.id, u.id));
    await audit(tx, {
      storeId: actor.storeId,
      staffUserId: actor.staffId,
      action: "login_code_set",
      details: { staffId: u.id, username: u.username },
    });
    return { id: u.id };
  });
}

export async function listStaff(db: DB, actor: Actor) {
  return db
    .select({
      id: staffUsers.id,
      name: staffUsers.name,
      username: staffUsers.username,
      role: staffUsers.role,
      active: staffUsers.active,
      hasLoginCode: sql<boolean>`${staffUsers.loginCodeHash} is not null`,
      createdAt: staffUsers.createdAt,
    })
    .from(staffUsers)
    .where(eq(staffUsers.storeId, actor.storeId))
    .orderBy(staffUsers.createdAt);
}

export async function createStaff(
  db: DB,
  actor: Actor,
  input: { name: string; username: string; password: string; role: "owner" | "employee"; managerPin?: string; loginCode?: string },
) {
  if (actor.role !== "owner") throw new AppError("FORBIDDEN");
  const username = input.username.trim().toLowerCase();
  const [exists] = await db
    .select({ id: staffUsers.id })
    .from(staffUsers)
    .where(sql`lower(${staffUsers.username}) = ${username}`);
  if (exists) throw new AppError("USERNAME_EXISTS");
  if (input.role === "owner" && input.loginCode && input.loginCode === input.managerPin) {
    throw new AppError("LOGIN_CODE_TAKEN", { reason: "same_as_manager_pin" });
  }
  const values = {
    storeId: actor.storeId,
    name: input.name.trim(),
    username,
    passwordHash: await hashSecret(input.password),
    role: input.role,
    managerPinHash: input.role === "owner" && input.managerPin ? await hashSecret(input.managerPin) : null,
    loginCodeHash: input.loginCode ? await hashSecret(input.loginCode) : null,
  };
  return db.transaction(async (tx) => {
    if (input.loginCode) await assertCodeFree(tx, actor, input.role, input.loginCode);
    const [u] = await tx.insert(staffUsers).values(values).returning({ id: staffUsers.id });
    await audit(tx, {
      storeId: actor.storeId,
      staffUserId: actor.staffId,
      action: "staff_created",
      details: { newStaffId: u.id, username, role: input.role },
    });
    return u;
  });
}

export async function setStaffActive(db: DB, actor: Actor, staffId: string, active: boolean) {
  if (actor.role !== "owner") throw new AppError("FORBIDDEN");
  if (staffId === actor.staffId) throw new AppError("VALIDATION", { reason: "cannot_deactivate_self" });
  const [u] = await db
    .update(staffUsers)
    .set({ active })
    .where(and(eq(staffUsers.id, staffId), eq(staffUsers.storeId, actor.storeId)))
    .returning({ id: staffUsers.id });
  if (!u) throw new AppError("NOT_FOUND");
  if (!active) {
    await audit(db, { storeId: actor.storeId, staffUserId: actor.staffId, action: "staff_deactivated", details: { staffId } });
  }
  return u;
}

import { beforeEach, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "@/db/schema";
import type { DB } from "@/db";
import type { Actor } from "@/server/ledger";
import { clearFailures } from "@/server/rateLimit";
import { checkLogin, checkLoginCode, createStaff, setLoginCode, setStaffActive, setupStore } from "@/server/staff";

let db: DB;
let owner: Actor;
let empId: string;

beforeEach(async () => {
  clearFailures("login-code:owner");
  clearFailures("login-code:employee");
  const client = new PGlite();
  db = drizzle(client, { schema }) as unknown as DB;
  await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  const o = await setupStore(db, {
    storeName: "מכולת", ownerName: "בעלים", username: "owner", password: "password1", managerPin: "9999", loginCode: "1111",
  });
  owner = { staffId: o.id, storeId: o.storeId, role: "owner" };
  empId = (await createStaff(db, owner, { name: "עובד", username: "emp", password: "password2", role: "employee", loginCode: "2222" })).id;
});

it("a code opens only its own role, is stored hashed, and stops working when the employee is deactivated", async () => {
  expect((await checkLoginCode(db, "owner", "1111")).id).toBe(owner.staffId);
  const emp = await checkLoginCode(db, "employee", "2222");
  expect(emp.id).toBe(empId);
  expect(emp.loginCodeHash).toMatch(/^\$argon2id\$/);
  await expect(checkLoginCode(db, "employee", "1111")).rejects.toMatchObject({ code: "BAD_CREDENTIALS" });
  await setStaffActive(db, owner, empId, false);
  await expect(checkLoginCode(db, "employee", "2222")).rejects.toMatchObject({ code: "BAD_CREDENTIALS" });
});

it("only the owner sets codes; same-role duplicates and the owner code are refused", async () => {
  const emp: Actor = { staffId: empId, storeId: owner.storeId, role: "employee" };
  await expect(setLoginCode(db, emp, empId, "4444")).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(
    createStaff(db, owner, { name: "ב", username: "emp2", password: "password3", role: "employee", loginCode: "2222" }),
  ).rejects.toMatchObject({ code: "LOGIN_CODE_TAKEN" });
  await expect(setLoginCode(db, owner, owner.staffId, "9999")).rejects.toMatchObject({ code: "LOGIN_CODE_TAKEN" });
  await setLoginCode(db, owner, empId, "4444");
  expect((await checkLoginCode(db, "employee", "4444")).id).toBe(empId);
  await expect(checkLoginCode(db, "employee", "2222")).rejects.toMatchObject({ code: "BAD_CREDENTIALS" });
});

it("parallel guesses stop at 10; the password still works", async () => {
  const codes = Array.from({ length: 30 }, (_, i) => String(5000 + i));
  const errs = await Promise.all(codes.map((c) => checkLoginCode(db, "employee", c).catch((e) => e.code)));
  expect(errs.filter((e) => e === "BAD_CREDENTIALS")).toHaveLength(10);
  await expect(checkLoginCode(db, "employee", "2222")).rejects.toMatchObject({ code: "RATE_LIMITED" });
  expect((await checkLogin(db, "emp", "password2")).id).toBe(empId);
});

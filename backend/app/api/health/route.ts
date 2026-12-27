import { NextResponse } from "next/server";

// Railway health check: the process is up. It does not touch the database.
export const dynamic = "force-dynamic";
export const GET = () => NextResponse.json({ ok: true });

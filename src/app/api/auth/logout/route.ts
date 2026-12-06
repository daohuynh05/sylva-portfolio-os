import { NextResponse } from "next/server";
import { clearStudioSessionCookie } from "@/lib/auth";

export async function POST() {
  await clearStudioSessionCookie();
  return NextResponse.json({ authenticated: false });
}

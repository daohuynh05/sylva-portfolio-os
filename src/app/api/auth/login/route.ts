import { NextResponse } from "next/server";
import { z } from "zod";
import { setStudioSessionCookie, verifyStudioPassword } from "@/lib/auth";

const loginSchema = z.object({
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Password is required" },
        { status: 400 }
      );
    }

    const ok = await verifyStudioPassword(parsed.data.password);
    if (!ok) {
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    await setStudioSessionCookie();
    return NextResponse.json({ authenticated: true });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}

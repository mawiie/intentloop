import { NextResponse } from "next/server";
import { z } from "zod";
import { enableDemoSession } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { env, isDemoMode } from "@/lib/env";

const schema = z.object({
  email: z.string().email()
});

function getRequestOrigin(request: Request) {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const forwardedHost = request.headers.get("x-forwarded-host");

  if (forwardedProto && forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  return new URL(request.url).origin || env.NEXT_PUBLIC_APP_URL;
}

export async function POST(request: Request) {
  if (isDemoMode) {
    await enableDemoSession();
    return NextResponse.json({ ok: true, mode: "demo", redirectTo: "/workspace" });
  }

  const body = schema.parse(await request.json());
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const { error } = await supabase.auth.signInWithOtp({
    email: body.email,
    options: {
      emailRedirectTo: `${getRequestOrigin(request)}/auth/callback`
    }
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, mode: "magic_link" });
}

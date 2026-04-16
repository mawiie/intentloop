import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isDemoMode } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { UserProfile } from "@/lib/types/domain";

const DEMO_COOKIE = "intentloop-demo-user";

export async function getCurrentUserProfile(): Promise<UserProfile | null> {
  if (isDemoMode) {
    const cookieStore = await cookies();
    const demoId = cookieStore.get(DEMO_COOKIE)?.value;

    if (!demoId) {
      return null;
    }

    return {
      id: demoId,
      email: "demo@intentloop.local",
      name: "IntentLoop Demo",
      locale: "en-US",
      timezone: "America/New_York",
      preferences: {
        quietHoursStart: "21:30",
        quietHoursEnd: "07:30",
        lowCapacityLabel: "Low-capacity day"
      },
      createdAt: new Date().toISOString()
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return null;
  }

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    name: user.user_metadata.full_name ?? null,
    locale: user.user_metadata.locale ?? "en-US",
    timezone: user.user_metadata.timezone ?? "America/New_York",
    preferences: {
      quietHoursStart: user.user_metadata.quiet_hours_start,
      quietHoursEnd: user.user_metadata.quiet_hours_end,
      lowCapacityLabel: user.user_metadata.low_capacity_label
    },
    createdAt: user.created_at ?? new Date().toISOString()
  };
}

export async function requireUserProfile() {
  const profile = await getCurrentUserProfile();
  if (!profile) {
    redirect("/auth");
  }

  return profile;
}

export async function enableDemoSession() {
  const cookieStore = await cookies();
  cookieStore.set(DEMO_COOKIE, "demo-user", {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/"
  });
}

export async function clearDemoSession() {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_COOKIE);
}

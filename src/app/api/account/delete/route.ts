import { NextResponse } from "next/server";
import { getCurrentUserProfile } from "@/lib/auth";
import { getRepository } from "@/lib/data";
import { uniqueId } from "@/lib/utils";

export async function POST() {
  const user = await getCurrentUserProfile();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const repository = await getRepository();
  const request = await repository.createAccountRequest({
    id: uniqueId("acctreq"),
    userId: user.id,
    type: "delete",
    status: "pending",
    createdAt: new Date().toISOString()
  });

  return NextResponse.json({
    ok: true,
    message: "Account deletion request recorded.",
    request
  });
}

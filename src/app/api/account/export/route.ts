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
  await repository.createAccountRequest({
    id: uniqueId("acctreq"),
    userId: user.id,
    type: "export",
    status: "fulfilled",
    createdAt: new Date().toISOString()
  });

  const bundle = await repository.exportBundle(user.id);

  return NextResponse.json(bundle, {
    headers: {
      "Content-Disposition": 'attachment; filename="intentloop-export.json"'
    }
  });
}

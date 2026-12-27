"use server";

import { cookies } from "next/headers";
import { checkActingAs } from "@/features/acting-as/server/service";
import { ACTING_AS_COOKIE } from "@/lib/routes";
import { failureMessage, requireSession } from "@/server/auth/require-session";

export type ActAsResult = { ok: true } | { ok: false; error: string };

/** `null` goes back to the account that signed in. */
export async function actAsAction(uid: string | null): Promise<ActAsResult> {
  await requireSession();
  const jar = await cookies();
  if (uid === null) {
    jar.delete(ACTING_AS_COOKIE);
    return { ok: true };
  }
  try {
    await checkActingAs(uid);
  } catch (error) {
    return { ok: false, error: failureMessage(error, { 404: "Esta conta não existe mais. Atualize a página." }, "Não foi possível trocar de pessoa. Tente de novo.") };
  }
  jar.set(ACTING_AS_COOKIE, uid, { httpOnly: true, sameSite: "lax", path: "/" });
  return { ok: true };
}

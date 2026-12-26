import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Account } from "../types";
import { getMyAccount } from "./service";
import { AppError } from "@/server/errors";
import { REJECTED_SESSION_PATH } from "@/lib/routes";
import { getSessionUser, type SessionUser } from "@/server/auth/session";

export type CurrentAccount = { user: SessionUser; account: Account | null };

export const loadCurrentAccount = cache(async (): Promise<CurrentAccount> => {
  const user = await getSessionUser();
  if (!user) redirect(REJECTED_SESSION_PATH);
  try {
    return { user, account: await getMyAccount() };
  } catch (error) {
    if (error instanceof AppError && error.status === 401) redirect(REJECTED_SESSION_PATH);
    return { user, account: null };
  }
});

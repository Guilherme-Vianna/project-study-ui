import "server-only";
import { redirect } from "next/navigation";
import { HOME_PATH, ONBOARDING_PATH } from "@/lib/routes";
import type { Role } from "../roles";
import { loadCurrentAccount } from "./current-account";

/** Page guards: `null` means the account could not be loaded; users with another role are sent to their own area. */
async function requireRole(role: Role) {
  const { account } = await loadCurrentAccount();
  if (!account) return null;
  if (!account.role) redirect(ONBOARDING_PATH);
  if (account.role !== role) redirect(HOME_PATH);
  return account;
}

export const requireTeacherAccount = () => requireRole("teacher");
export const requireStudentAccount = () => requireRole("student");

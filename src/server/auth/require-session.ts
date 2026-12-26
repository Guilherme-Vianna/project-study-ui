import "server-only";
import { redirect } from "next/navigation";
import { LOGIN_PATH } from "@/lib/routes";
import { AppError } from "@/server/errors";
import { getSessionUser } from "./session";

/** First line of every server action: an expired session goes back to the login page. */
export async function requireSession() {
  if (!(await getSessionUser())) redirect(LOGIN_PATH);
}

export function redirectIfSignedOut(error: unknown) {
  if (error instanceof AppError && error.status === 401) redirect(LOGIN_PATH);
}

/** Picks the user-facing message for a failed service call. */
export function failureMessage(error: unknown, messages: Partial<Record<number, string>>, fallback: string): string {
  redirectIfSignedOut(error);
  return (error instanceof AppError && messages[error.status]) || fallback;
}

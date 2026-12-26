import "server-only";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { env } from "@/server/env";
import { AppError, unauthorized } from "@/server/errors";
import { logError } from "@/server/log";

export type Claims = Record<string, unknown>;

function auth() {
  const [existing] = getApps();
  if (existing) return getAuth(existing);
  const { FIREBASE_CREDENTIALS_BASE64: encoded, NEXT_PUBLIC_FIREBASE_PROJECT_ID: projectId } = env();
  const credential = encoded
    ? cert(JSON.parse(Buffer.from(encoded, "base64").toString("utf8")))
    : applicationDefault();
  return getAuth(initializeApp({ credential, projectId }));
}

async function call<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "auth/user-not-found") {
      throw unauthorized();
    }
    logError("identity provider call failed", error);
    throw new AppError(503, "unavailable", "Identity provider is unavailable");
  }
}

export function getClaims(uid: string): Promise<Claims> {
  return call(async () => ({ ...(await auth().getUser(uid)).customClaims }));
}

export function setClaims(uid: string, claims: Claims): Promise<void> {
  return call(() => auth().setCustomUserClaims(uid, Object.keys(claims).length ? claims : null));
}

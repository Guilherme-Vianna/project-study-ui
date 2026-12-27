import { afterEach, expect, it, vi } from "vitest";
import { ACTING_AS_COOKIE, SESSION_COOKIE } from "@/lib/routes";

const { jar, jwtVerify } = vi.hoisted(() => ({ jar: new Map<string, string>(), jwtVerify: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined) }) }));
vi.mock("next/server", () => ({ connection: async () => undefined }));
vi.mock("jose", () => ({ createRemoteJWKSet: vi.fn(), jwtVerify }));
vi.mock("@/server/db/client", () => ({
  db: () => ({ select: () => ({ from: () => ({ where: async () => [{ firstName: "Grace", lastName: "Hopper" }] }) }) }),
}));

const { getSessionUser } = await import("./session");

afterEach(() => vi.unstubAllEnvs());

it("acts as another person only in development and only when signed in", async () => {
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "project");
  jwtVerify.mockResolvedValue({ payload: { sub: "me", exp: 1 } });
  jar.set(ACTING_AS_COOKIE, "grace");

  vi.stubEnv("NODE_ENV", "development");
  expect(await getSessionUser()).toBeNull();
  jar.set(SESSION_COOKIE, "token");
  expect(await getSessionUser()).toMatchObject({ uid: "grace", name: "Grace Hopper" });

  vi.stubEnv("NODE_ENV", "production");
  expect(await getSessionUser()).toMatchObject({ uid: "me" });
});

import { vi } from "vitest";
import { TEST_DATABASE_URL } from "./global-setup";

process.env.DATABASE_URL = TEST_DATABASE_URL;
// Test data is disposable: skip waiting for the disk on every commit.
process.env.PGOPTIONS = "-c synchronous_commit=off";
process.env.DB_POOL_SIZE = "4";

vi.mock("@/server/auth/session", async () => {
  const { currentUser } = await import("./world");
  return { getSessionUser: async () => currentUser.getStore() ?? null };
});
vi.mock("@/server/auth/identity", async () => {
  const { identity } = await import("./world");
  return { getClaims: identity.getClaims, setClaims: identity.setClaims };
});
vi.mock("@/server/storage", async () => {
  const { storage } = await import("./world");
  return storage;
});

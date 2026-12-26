import { describe, expect, it } from "vitest";
import { authErrorMessage } from "./errors";

describe("authErrorMessage", () => {
  it("maps wrong credentials to a single message that does not reveal which field is wrong", () => {
    expect(authErrorMessage({ code: "auth/invalid-credential" })).toBe(
      authErrorMessage({ code: "auth/user-not-found" }),
    );
    expect(authErrorMessage({ code: "auth/invalid-credential" })).toMatch(/E-mail ou senha incorretos/);
  });
});

import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import { HOME_PATH, LOGIN_PATH, REJECTED_SESSION_PATH, SESSION_COOKIE } from "@/lib/routes";
import { proxy } from "./proxy";

const visit = (path: string) => proxy(new NextRequest(new URL(path, "http://localhost"), { headers: { cookie: `${SESSION_COOKIE}=stale` } }));

it("drops a session the server rejected instead of sending it back to the home page", () => {
  expect(visit(LOGIN_PATH).headers.get("location")).toBe(`http://localhost${HOME_PATH}`);
  const response = visit(REJECTED_SESSION_PATH);
  expect(response.headers.get("location")).toBeNull();
  expect(response.cookies.get(SESSION_COOKIE)).toMatchObject({ value: "", expires: new Date(0) });
});

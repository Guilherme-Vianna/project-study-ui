import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/server/errors";

const { api, getSessionUser, RedirectSignal } = vi.hoisted(() => ({
  api: { registerProfile: vi.fn(), updateMyProfile: vi.fn(), getMyAccount: vi.fn() },
  getSessionUser: vi.fn(),
  RedirectSignal: class RedirectSignal extends Error {
    constructor(readonly url: string) {
      super(url);
    }
  },
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new RedirectSignal(url);
  },
}));
vi.mock("@/features/account/server/service", () => api);
vi.mock("@/server/auth/session", () => ({ getSessionUser }));

const { registerStudentAction, registerTeacherAction, updateProfileAction } = await import("./actions");
const empty = { fieldErrors: {}, formError: null };
type Action = typeof registerTeacherAction;

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

async function run(action: Action, values: Record<string, string>) {
  try {
    return { state: await action(empty, form(values)) };
  } catch (error) {
    if (error instanceof RedirectSignal) return { redirect: error.url };
    throw error;
  }
}

const ana = { firstName: "Ana", lastName: "Souza" };

describe("register actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getSessionUser.mockResolvedValue({ uid: "u1" });
  });

  it("registers a teacher with normalized data and opens the home page", async () => {
    api.registerProfile.mockResolvedValue({});
    const result = await run(registerTeacherAction, {
      ...ana,
      postalCode: "01310-100",
      mobilePhone: "(11) 98765-4321",
      birthDate: "",
    });

    expect(api.registerProfile).toHaveBeenCalledWith("teacher", {
      ...ana,
      postalCode: "01310100",
      mobilePhone: "11987654321",
    });
    expect(result.redirect).toBe("/inicio?bem-vindo=teacher");
  });

  it("explains that an account cannot have both roles", async () => {
    api.registerProfile.mockRejectedValue(new AppError(409, "other_role"));
    const result = await run(registerStudentAction, ana);
    expect(result.state?.formError).toMatch(/já está cadastrada como professor/);
  });

  it("maps API validation errors to the fields", async () => {
    api.registerProfile.mockRejectedValue(
      new AppError(422, "invalid_input", undefined, [{ path: ["mobilePhone"], message: "bad" }]),
    );
    const result = await run(registerTeacherAction, { ...ana, mobilePhone: "(11) 98765-4321" });
    expect(result.state?.fieldErrors.mobilePhone).toMatch(/celular com DDD/);
  });
});

describe("updateProfileAction", () => {
  const student = { ...ana, birthDate: null, postalCode: "01310100", mobilePhone: null };

  beforeEach(() => {
    vi.clearAllMocks();
    getSessionUser.mockResolvedValue({ uid: "u1" });
    api.getMyAccount.mockResolvedValue({ role: "student", student, teacher: null });
  });

  it("updates the profile of the current role and returns to the profile page", async () => {
    api.updateMyProfile.mockResolvedValue({});
    const result = await run(updateProfileAction, { ...ana, postalCode: "29550-000", mobilePhone: "27998751326" });

    expect(api.updateMyProfile).toHaveBeenCalledWith("student", {
      ...ana,
      postalCode: "29550000",
      mobilePhone: "27998751326",
    });
    expect(result.redirect).toBe("/perfil?salvo=1");
  });
});

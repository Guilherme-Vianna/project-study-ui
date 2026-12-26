import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  destroyServerSession: vi.fn(),
  router: { replace: vi.fn() },
}));

vi.mock("firebase/auth", () => ({ signOut: mocks.signOut }));
vi.mock("next/navigation", () => ({ useRouter: () => mocks.router }));
vi.mock("@/features/auth/client-session", () => ({ destroyServerSession: mocks.destroyServerSession }));
vi.mock("@/features/auth/firebase-client", () => ({ isFirebaseConfigured: () => true, getFirebaseAuth: () => ({}) }));

const { AccountMenu } = await import("./account-menu");

function renderMenu() {
  render(<AccountMenu name="Guilherme Vianna" email="gui@exemplo.com" roleLabel="Professor" />);
  return screen.getByRole("button", { name: /Abrir menu da conta/ });
}

describe("AccountMenu", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("signs out of Firebase and the server session", async () => {
    await userEvent.click(renderMenu());
    await userEvent.click(screen.getByRole("menuitem", { name: "Sair" }));

    await waitFor(() => expect(mocks.router.replace).toHaveBeenCalledWith("/"));
    expect(mocks.signOut).toHaveBeenCalled();
    expect(mocks.destroyServerSession).toHaveBeenCalled();
  });
});

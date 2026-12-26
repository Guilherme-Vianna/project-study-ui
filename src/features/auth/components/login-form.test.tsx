import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const firebase = vi.hoisted(() => ({
  onAuthStateChanged: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  updateProfile: vi.fn(),
  signOut: vi.fn(),
}));
const router = vi.hoisted(() => ({ replace: vi.fn() }));
const session = vi.hoisted(() => ({ createServerSession: vi.fn() }));

vi.mock("firebase/auth", () => firebase);
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/features/auth/client-session", () => session);
vi.mock("@/features/auth/firebase-client", () => ({
  isFirebaseConfigured: () => true,
  getFirebaseAuth: () => ({}),
  createGoogleProvider: () => ({}),
}));

const { LoginForm } = await import("./login-form");

const user = { uid: "u1" };

function renderSignedOut() {
  firebase.onAuthStateChanged.mockImplementation((_auth, callback) => {
    queueMicrotask(() => callback(null));
    return vi.fn();
  });
  render(<LoginForm />);
  return screen.findByRole("button", { name: "Entrar com e-mail" });
}

describe("LoginForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    session.createServerSession.mockResolvedValue(undefined);
  });

  it("validates the fields before calling Firebase and focuses the first invalid one", async () => {
    const submit = await renderSignedOut();
    await userEvent.click(submit);

    expect(await screen.findByText("Digite seu e-mail.")).toBeInTheDocument();
    expect(screen.getByText("Digite sua senha.")).toBeInTheDocument();
    expect(screen.getByLabelText("E-mail")).toHaveFocus();
    expect(screen.getByLabelText("E-mail")).toHaveAttribute("aria-invalid", "true");
    expect(firebase.signInWithEmailAndPassword).not.toHaveBeenCalled();
  });

  it("signs in with email, creates the server session and opens the home page", async () => {
    firebase.signInWithEmailAndPassword.mockResolvedValue({ user });
    const submit = await renderSignedOut();

    await userEvent.type(screen.getByLabelText("E-mail"), " ana@exemplo.com ");
    await userEvent.type(screen.getByLabelText("Senha"), "segredo123");
    await userEvent.click(submit);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/inicio"));
    expect(firebase.signInWithEmailAndPassword).toHaveBeenCalledWith({}, "ana@exemplo.com", "segredo123");
    expect(session.createServerSession).toHaveBeenCalledWith(user, true);
  });

  it("restores an existing Firebase session without asking for credentials", async () => {
    firebase.onAuthStateChanged.mockImplementation((_auth, callback) => {
      queueMicrotask(() => callback(user));
      return vi.fn();
    });
    render(<LoginForm />);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/inicio"));
    expect(session.createServerSession).toHaveBeenCalledWith(user, true);
  });
});

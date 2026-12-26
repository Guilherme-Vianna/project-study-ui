import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({ saveSubjectAction: vi.fn(), deleteSubjectAction: vi.fn() }));
vi.mock("@/features/subjects/actions", () => actions);

const { SubjectBoard } = await import("./subject-board");

const subjects = [
  { id: "1", name: "Trigonometria", description: "Seno e cosseno", createdAt: "2026-10-01", createdLabel: "01 de out." },
  { id: "2", name: "Inglês", description: null, createdAt: "2026-10-10", createdLabel: "10 de out." },
];

describe("SubjectBoard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("confirms deletion and shows why it failed", async () => {
    actions.deleteSubjectAction.mockResolvedValue({ ok: false, error: "Este assunto está em um plano de estudo." });
    render(<SubjectBoard subjects={subjects} />);
    await userEvent.click(screen.getByRole("button", { name: "Excluir Inglês" }));

    const dialog = screen.getByRole("dialog", { name: "Excluir “Inglês”?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Excluir assunto" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("plano de estudo");
    expect(actions.deleteSubjectAction).toHaveBeenCalledWith("2");
  });
});

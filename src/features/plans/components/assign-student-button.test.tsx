import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AssignableStudent } from "./assign-student-button";

const assignPlanAction = vi.hoisted(() => vi.fn());
vi.mock("@/features/plans/actions", () => ({ assignPlanAction }));

const { AssignStudentButton } = await import("./assign-student-button");

const students: AssignableStudent[] = [
  { id: "1", name: "Bruno Lima", phone: "(27) 99875-1326", status: "free", otherPlanTitle: null },
  { id: "2", name: "Ágata Souza", phone: null, status: "free", otherPlanTitle: null },
  { id: "3", name: "Caio Prado", phone: null, status: "other-plan", otherPlanTitle: "Inglês básico" },
  { id: "4", name: "Dani Rocha", phone: null, status: "this-plan", otherPlanTitle: null },
];

function openPicker() {
  render(<AssignStudentButton planId="p1" planTitle="ENEM" students={students} />);
  return userEvent.click(screen.getByRole("button", { name: "Atribuir plano" }));
}

describe("AssignStudentButton", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("keeps the modal open and lists students that failed", async () => {
    assignPlanAction.mockImplementation(async (_plan: string, id: string) =>
      id === "1" ? { ok: true } : { ok: false, error: "Este aluno já tem um plano ativo." },
    );
    await openPicker();
    const dialog = screen.getByRole("dialog");
    await userEvent.click(within(dialog).getByRole("checkbox", { name: /Bruno Lima/ }));
    await userEvent.click(within(dialog).getByRole("checkbox", { name: /Ágata Souza/ }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Atribuir a 2 alunos" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Ágata Souza: Este aluno já tem um plano ativo.");
    expect(within(dialog).getByRole("checkbox", { name: /Ágata Souza/ })).toBeChecked();
    expect(within(dialog).getByRole("checkbox", { name: /Bruno Lima/ })).not.toBeChecked();
  });
});

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyPlanDraft, type ExerciseOption } from "@/features/plans/model";

const mocks = vi.hoisted(() => ({
  savePlanAction: vi.fn(),
  saveSubjectAction: vi.fn(),
  saveExerciseAction: vi.fn(),
  router: { push: vi.fn() },
}));

vi.mock("@/features/plans/actions", () => ({ savePlanAction: mocks.savePlanAction }));
vi.mock("@/features/subjects/actions", () => ({ saveSubjectAction: mocks.saveSubjectAction }));
vi.mock("@/features/exercises/actions", () => ({ saveExerciseAction: mocks.saveExerciseAction }));
vi.mock("next/navigation", () => ({ useRouter: () => mocks.router }));

const { PlanEditor } = await import("./plan-editor");

const subjects = [
  { id: "s1", name: "Trigonometria" },
  { id: "s2", name: "Gramática" },
];
const exercises: ExerciseOption[] = [
  { id: "e1", title: "Seno de 30°", subjects: [subjects[0]] },
  { id: "e2", title: "Redação", subjects: [subjects[1]] },
];

function renderEditor() {
  render(<PlanEditor planId={null} initialDraft={emptyPlanDraft()} subjects={subjects} exercises={exercises} cancelHref="/planos" />);
}

describe("PlanEditor", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("adds a subject with a weekly goal and suggested days", async () => {
    mocks.savePlanAction.mockResolvedValue(undefined);
    renderEditor();
    await userEvent.type(screen.getByLabelText("Nome do plano"), "ENEM");
    await userEvent.click(screen.getByRole("button", { name: "Trigonometria" }));
    await userEvent.type(screen.getByLabelText("Horas por semana de Trigonometria"), "3");
    await userEvent.click(within(screen.getByRole("group", { name: "Dias sugeridos para Trigonometria" })).getByRole("button", { name: "Segunda" }));

    expect(screen.getByText("3h")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Criar plano" }));
    await waitFor(() => expect(mocks.savePlanAction).toHaveBeenCalled());
    expect(mocks.savePlanAction.mock.calls[0][1].subjects).toEqual([{ subjectId: "s1", weeklyHours: "3", weekdays: ["monday"] }]);
  });
});

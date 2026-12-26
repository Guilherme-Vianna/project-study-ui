import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ submitAttemptAction: vi.fn() }));
vi.mock("@/features/attempts/actions", () => ({ submitAttemptAction: mocks.submitAttemptAction }));

const { AttemptForm } = await import("./attempt-form");

const openQuestion = { id: "q1", type: "open_answer" as const, statement: null, options: [] };
const choiceQuestion = {
  id: "q2",
  type: "multiple_choice" as const,
  statement: "Quanto é sen 30°?",
  options: [
    { id: "o1", text: "1/2", image: null },
    { id: "o2", text: "1", image: null },
  ],
};

describe("AttemptForm", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("answers several questions at once inside a package", async () => {
    mocks.submitAttemptAction.mockResolvedValue({ ok: false, errors: {}, formError: "Você já respondeu este exercício." });
    render(<AttemptForm exerciseId="e1" packageId="p1" estimatedHours={1} questions={[choiceQuestion, openQuestion]} attemptsCount={0} />);
    expect(screen.getByText("Quanto é sen 30°?")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Enviar respostas" }));
    expect(screen.getByText("Escolha pelo menos uma alternativa.")).toBeInTheDocument();
    expect(screen.getByText("Escreva sua resposta.")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("checkbox", { name: /Alternativa A/ }));
    await userEvent.type(screen.getByLabelText("Resposta da questão 2"), "texto");
    await userEvent.click(screen.getByRole("button", { name: "Enviar respostas" }));
    await waitFor(() => expect(mocks.submitAttemptAction).toHaveBeenCalled());
    const [target, , , draft] = mocks.submitAttemptAction.mock.calls[0];
    expect(target).toEqual({ packageId: "p1" });
    expect(draft.answers.q2.selectedOptionIds).toEqual(["o1"]);
    expect(draft.answers.q1.answerText).toBe("texto");
    expect(await screen.findByText("Você já respondeu este exercício.")).toBeInTheDocument();
  });
});

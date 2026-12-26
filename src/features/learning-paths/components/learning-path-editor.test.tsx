import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { emptyLearningPathDraft } from "@/features/learning-paths/model";

const mocks = vi.hoisted(() => ({ saveLearningPathAction: vi.fn(), saveMockExamAction: vi.fn() }));
vi.mock("@/features/learning-paths/actions", () => ({ saveLearningPathAction: mocks.saveLearningPathAction }));
vi.mock("@/features/mock-exams/actions", () => ({ saveMockExamAction: mocks.saveMockExamAction }));
vi.mock("@/features/subjects/actions", () => ({ saveSubjectAction: vi.fn() }));
vi.mock("@/features/exercises/actions", () => ({ saveExerciseAction: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const { LearningPathEditor } = await import("./learning-path-editor");

it("builds a path in order, creating a mock exam without losing the draft", async () => {
  Element.prototype.scrollIntoView = vi.fn();
  mocks.saveLearningPathAction.mockResolvedValue(undefined);
  mocks.saveMockExamAction.mockResolvedValue({ ok: true, mockExam: { id: "m1", title: "Nivelamento", minimumScore: 70, exerciseCount: 1 } });
  const exercises = [{ id: "e1", title: "Seno de 30°", types: ["open_answer" as const], questionCount: 1, subjects: [] }];
  render(<LearningPathEditor pathId={null} initialDraft={emptyLearningPathDraft()} subjects={[{ id: "s1", name: "Trigonometria" }]} exercises={exercises} mockExams={[]} />);

  await userEvent.type(screen.getByLabelText("Nome da trilha"), "Do zero");
  await userEvent.selectOptions(screen.getByLabelText("Assunto"), "Trigonometria");
  await userEvent.click(screen.getByRole("button", { name: "Teoria" }));
  await userEvent.type(screen.getByLabelText("Título da etapa"), "O que é seno");
  await userEvent.click(screen.getByRole("button", { name: "Criar trilha" }));
  expect(screen.getByText("Escreva um texto ou adicione pelo menos um link.")).toBeInTheDocument();
  await userEvent.type(screen.getByLabelText("Endereço do link"), "youtube.com/aula");

  await userEvent.click(screen.getByRole("button", { name: "Simulado" }));
  await userEvent.click(screen.getByRole("button", { name: "Criar simulado" }));
  const dialog = screen.getByRole("dialog");
  await userEvent.type(within(dialog).getByLabelText("Nome do simulado"), "Nivelamento");
  await userEvent.click(within(dialog).getByRole("combobox", { name: "Adicionar exercícios" }));
  await userEvent.click(screen.getByRole("option", { name: /Seno de 30°/ }));
  await userEvent.click(within(dialog).getByRole("button", { name: "Criar simulado" }));
  expect(await screen.findByText("Simulado “Nivelamento” criado e colocado na etapa 2.")).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

  await userEvent.click(screen.getByRole("button", { name: "Mover “Nivelamento” para cima" }));
  expect(screen.getByText("“Nivelamento” agora é o item 1 de 2.")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Criar trilha" }));
  await waitFor(() => expect(mocks.saveLearningPathAction).toHaveBeenCalledOnce());
  const [, draft] = mocks.saveLearningPathAction.mock.calls[0];
  expect(draft).toMatchObject({ title: "Do zero", subjectId: "s1", steps: [{ kind: "mock_exam", mockExamId: "m1" }, { title: "O que é seno" }] });
});

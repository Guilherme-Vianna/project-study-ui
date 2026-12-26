import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyDraft } from "@/features/exercises/model";

const mocks = vi.hoisted(() => {
  process.env.NEXT_PUBLIC_IMAGE_UPLOADS = "true";
  return {
  saveExerciseAction: vi.fn(),
  uploadImage: vi.fn(),
  discardUploadedImage: vi.fn(),
  router: { push: vi.fn() },
  };
});

vi.mock("@/features/exercises/actions", () => ({ saveExerciseAction: mocks.saveExerciseAction }));
vi.mock("@/features/exercises/upload", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/exercises/upload")>()),
  uploadImage: mocks.uploadImage,
  discardUploadedImage: mocks.discardUploadedImage,
}));
vi.mock("next/navigation", () => ({ useRouter: () => mocks.router }));

const { ExerciseEditor } = await import("./exercise-editor");

const subjects = [
  { id: "s1", name: "Trigonometria" },
  { id: "s2", name: "Geometria" },
];

function renderEditor() {
  render(<ExerciseEditor exerciseId={null} initialDraft={emptyDraft()} subjects={subjects} />);
}

describe("ExerciseEditor", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("validates title, empty options and the correct answer before saving", async () => {
    renderEditor();
    await userEvent.click(screen.getByRole("button", { name: "Criar exercício" }));

    expect(screen.getByText("Dê um título ao exercício.")).toBeInTheDocument();
    expect(screen.getAllByText(/Escreva a alternativa/)).toHaveLength(4);
    expect(screen.getByText("Marque qual alternativa está correta.")).toBeInTheDocument();
    expect(mocks.saveExerciseAction).not.toHaveBeenCalled();
  });

  it("builds a multiple choice exercise with subjects", async () => {
    mocks.saveExerciseAction.mockResolvedValue(undefined);
    renderEditor();

    await userEvent.type(screen.getByLabelText("Título"), "Seno de 30°");
    await userEvent.click(screen.getByRole("button", { name: "Remover alternativa D" }));
    await userEvent.click(screen.getByRole("button", { name: "Remover alternativa C" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Questão 1, alternativa A" }), "1/2");
    await userEvent.type(screen.getByRole("textbox", { name: "Questão 1, alternativa B" }), "1");
    await userEvent.click(screen.getAllByRole("checkbox", { name: "Resposta correta" })[0]);
    await userEvent.click(screen.getByRole("checkbox", { name: "Trigonometria" }));
    await userEvent.type(screen.getByLabelText(/Tempo estimado/), "0,5");
    await userEvent.click(screen.getByRole("button", { name: "Criar exercício" }));

    await waitFor(() => expect(mocks.saveExerciseAction).toHaveBeenCalled());
    const [id, draft] = mocks.saveExerciseAction.mock.calls[0];
    expect(id).toBeNull();
    expect(draft).toMatchObject({ title: "Seno de 30°", subjectIds: ["s1"], estimatedHours: "0,5" });
    expect(draft.questions[0].options.map((option: { text: string; isCorrect: boolean }) => [option.text, option.isCorrect])).toEqual([
      ["1/2", true],
      ["1", false],
    ]);
  });
});

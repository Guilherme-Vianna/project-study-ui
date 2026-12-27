import { createKeyFactory } from "@/lib/draft-keys";
import { isWebUrl, normalizeWebUrl } from "@/lib/url";

export const PATH_LIMITS = { title: 200, description: 5000, content: 20000, url: 2048, steps: 50, links: 20, exercises: 100 };

export const PATH_FILE_FORMAT = "project-study/learning-path";
/** Below the 1 MB that Next.js accepts in a server action. */
export const PATH_FILE_BYTES = 1_000_000;
export const PATH_FILE_TOO_LARGE = "O arquivo passa de 1 MB. Divida a trilha em partes menores e importe cada uma.";

export function pathFileName(title: string) {
  const slug = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80).replace(/^-|-$/g, "");
  return `trilha-${slug || "exportada"}.json`;
}

export type StepKind = "theory" | "exercises" | "mock_exam";

export const STEP_KINDS: { value: StepKind; label: string; description: string }[] = [
  { value: "theory", label: "Teoria", description: "Texto e links de aulas" },
  { value: "exercises", label: "Exercícios", description: "Exercícios da sua lista" },
  { value: "mock_exam", label: "Simulado", description: "Um simulado que você montou" },
];

export const STEP_KIND_LABELS = Object.fromEntries(STEP_KINDS.map(({ value, label }) => [value, label])) as Record<StepKind, string>;

export type LinkDraft = { key: string; title: string; url: string };

/** Holds the fields of every kind; only the ones of `kind` are shown and saved. */
export type StepDraft = {
  key: string;
  id: string | null;
  kind: StepKind;
  title: string;
  content: string;
  links: LinkDraft[];
  exerciseIds: string[];
  mockExamId: string;
};

export type LearningPathDraft = { title: string; description: string; subjectId: string; steps: StepDraft[] };

export type StepPayload =
  | { id: string | null; kind: "theory"; title: string; content: string | null; links: { title: string | null; url: string }[] }
  | { id: string | null; kind: "exercises"; title: string; exerciseIds: string[] }
  | { id: string | null; kind: "mock_exam"; mockExamId: string };

export type LearningPathPayload = { title: string; description: string | null; subjectId: string; steps: StepPayload[] };

export type StepErrors = { title?: string; content?: string; links?: Record<string, string>; exercises?: string; mockExam?: string };

export type LearningPathErrors = {
  title?: string;
  description?: string;
  subject?: string;
  steps?: string;
  stepErrors?: Record<string, StepErrors>;
};

const newStepKey = createKeyFactory("step");
const newLinkKey = createKeyFactory("link");

export function emptyLink(): LinkDraft {
  return { key: newLinkKey(), title: "", url: "" };
}

export function emptyStep(kind: StepKind): StepDraft {
  return {
    key: newStepKey(),
    id: null,
    kind,
    title: "",
    content: "",
    links: kind === "theory" ? [emptyLink()] : [],
    exerciseIds: [],
    mockExamId: "",
  };
}

export function emptyLearningPathDraft(): LearningPathDraft {
  return { title: "", description: "", subjectId: "", steps: [] };
}

const filledLinks = (step: StepDraft) => step.links.filter((link) => link.url.trim() || link.title.trim());

export function hasStepErrors(errors: StepErrors | undefined) {
  return Boolean(errors && (errors.title || errors.content || errors.exercises || errors.mockExam || Object.keys(errors.links ?? {}).length));
}

export function hasLearningPathErrors({ stepErrors, ...errors }: LearningPathErrors) {
  return Object.values(errors).some(Boolean) || Object.values(stepErrors ?? {}).some(hasStepErrors);
}

function validateStep(step: StepDraft): StepErrors {
  if (step.kind === "mock_exam") return step.mockExamId ? {} : { mockExam: "Escolha um simulado." };

  const errors: StepErrors = {};
  const title = step.title.trim();
  if (!title) errors.title = "Dê um título à etapa.";
  else if (title.length > PATH_LIMITS.title) errors.title = `Use até ${PATH_LIMITS.title} caracteres.`;

  if (step.kind === "exercises") {
    if (step.exerciseIds.length === 0) errors.exercises = "Escolha pelo menos um exercício.";
    else if (step.exerciseIds.length > PATH_LIMITS.exercises) errors.exercises = `Use até ${PATH_LIMITS.exercises} exercícios.`;
    return errors;
  }

  const links = filledLinks(step);
  if (!step.content.trim() && links.length === 0) errors.content = "Escreva um texto ou adicione pelo menos um link.";
  else if (step.content.trim().length > PATH_LIMITS.content) errors.content = `Use até ${PATH_LIMITS.content} caracteres.`;
  const invalid = links.filter(({ url }) => !isWebUrl(normalizeWebUrl(url)) || normalizeWebUrl(url).length > PATH_LIMITS.url);
  if (invalid.length) {
    errors.links = Object.fromEntries(invalid.map(({ key }) => [key, "Use um endereço completo, como https://www.youtube.com/watch…"]));
  }
  return errors;
}

export function validateLearningPath(draft: LearningPathDraft): LearningPathErrors {
  const errors: LearningPathErrors = {};
  const title = draft.title.trim();
  if (!title) errors.title = "Dê um nome à trilha.";
  else if (title.length > PATH_LIMITS.title) errors.title = `Use até ${PATH_LIMITS.title} caracteres.`;
  if (draft.description.trim().length > PATH_LIMITS.description) errors.description = `Use até ${PATH_LIMITS.description} caracteres.`;
  if (!draft.subjectId) errors.subject = "Escolha o assunto da trilha.";
  if (draft.steps.length === 0) errors.steps = "Adicione pelo menos uma etapa.";
  else if (draft.steps.length > PATH_LIMITS.steps) errors.steps = `Use até ${PATH_LIMITS.steps} etapas.`;
  const stepErrors = draft.steps.map((step) => [step.key, validateStep(step)] as const).filter(([, found]) => hasStepErrors(found));
  if (stepErrors.length) errors.stepErrors = Object.fromEntries(stepErrors);
  return errors;
}

function toStepPayload(step: StepDraft): StepPayload {
  const { id, kind } = step;
  if (kind === "mock_exam") return { id, kind, mockExamId: step.mockExamId };
  const title = step.title.trim();
  if (kind === "exercises") return { id, kind, title, exerciseIds: [...new Set(step.exerciseIds)] };
  const links = filledLinks(step).map((link) => ({ title: link.title.trim() || null, url: normalizeWebUrl(link.url) }));
  return { id, kind, title, content: step.content.trim() || null, links };
}

export function toLearningPathPayload(draft: LearningPathDraft): LearningPathPayload {
  return {
    title: draft.title.trim(),
    description: draft.description.trim() || null,
    subjectId: draft.subjectId,
    steps: draft.steps.map(toStepPayload),
  };
}

export function stepCountLabel(count: number) {
  return count === 1 ? "1 etapa" : `${count} etapas`;
}

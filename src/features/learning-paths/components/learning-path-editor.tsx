"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { EditorFooter } from "@/components/app/editor-footer";
import { useUnsavedWarning } from "@/components/app/use-unsaved-warning";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormSection } from "@/components/ui/form-section";
import { PlusIcon } from "@/components/ui/icons";
import { Modal } from "@/components/ui/modal";
import { SelectField } from "@/components/ui/select-field";
import { SortableList } from "@/components/ui/sortable-list";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import type { SavedExercise } from "@/features/exercises/actions";
import { ExerciseEditor } from "@/features/exercises/components/exercise-editor";
import { emptyDraft, type ExerciseListOption } from "@/features/exercises/model";
import { saveLearningPathAction } from "@/features/learning-paths/actions";
import {
  emptyStep,
  hasLearningPathErrors,
  hasStepErrors,
  PATH_LIMITS,
  STEP_KIND_LABELS,
  STEP_KINDS,
  validateLearningPath,
  type LearningPathDraft,
  type LearningPathErrors,
  type StepDraft,
  type StepKind,
} from "@/features/learning-paths/model";
import { MockExamEditor } from "@/features/mock-exams/components/mock-exam-editor";
import { emptyMockExamDraft, type MockExamOption } from "@/features/mock-exams/model";
import { exerciseCountLabel } from "@/features/packages/model";
import type { SkillGroupOption } from "@/features/skills/model";
import { SubjectFormDialog, type SubjectDraft } from "@/features/subjects/components/subject-form-dialog";
import { LEARNING_PATHS_PATH } from "@/lib/routes";
import { StepFields } from "./step-fields";
import { StepRow } from "./step-row";

type SubjectOption = { id: string; name: string };

type LearningPathEditorProps = {
  pathId: string | null;
  initialDraft: LearningPathDraft;
  subjects: SubjectOption[];
  exercises: ExerciseListOption[];
  mockExams: MockExamOption[];
  skillGroups?: SkillGroupOption[];
};

/** What is being created in a modal, and the step that asked for it. */
type Creating = { kind: "exercise" | "mock_exam"; stepKey: string };

const byName = (a: SubjectOption, b: SubjectOption) => a.name.localeCompare(b.name, "pt-BR");

export function LearningPathEditor({ pathId, initialDraft, subjects: initialSubjects, exercises: initialExercises, mockExams: initialMockExams, skillGroups = [] }: LearningPathEditorProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(initialDraft);
  const [subjects, setSubjects] = useState(initialSubjects);
  const [exercises, setExercises] = useState(initialExercises);
  const [mockExams, setMockExams] = useState(initialMockExams);
  const [openSteps, setOpenSteps] = useState<string[]>([]);
  const [errors, setErrors] = useState<LearningPathErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [subjectDraft, setSubjectDraft] = useState<SubjectDraft | null>(null);
  const [creating, setCreating] = useState<Creating | null>(null);
  const [pending, startTransition] = useTransition();
  const leaveHref = pathId ? `${LEARNING_PATHS_PATH}/${pathId}` : LEARNING_PATHS_PATH;
  useUnsavedWarning(dirty && !pending);

  function change(patch: Partial<LearningPathDraft>, field: keyof LearningPathErrors) {
    setDraft((current) => ({ ...current, ...patch }));
    setDirty(true);
    setNotice(null);
    setFormError(null);
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function changeStep(key: string, update: (step: StepDraft) => Partial<StepDraft>) {
    setDraft((current) => ({ ...current, steps: current.steps.map((step) => (step.key === key ? { ...step, ...update(step) } : step)) }));
    setDirty(true);
    setNotice(null);
    setFormError(null);
    setErrors((current) => ({ ...current, stepErrors: { ...current.stepErrors, [key]: {} } }));
  }

  function addStep(kind: StepKind) {
    const step = emptyStep(kind);
    flushSync(() => {
      change({ steps: [...draft.steps, step] }, "steps");
      setOpenSteps([step.key]);
    });
    document.getElementById(`step-${step.key}`)?.querySelector<HTMLElement>("input, select, button")?.focus();
  }

  function moveStep(from: number, to: number) {
    const steps = [...draft.steps];
    steps.splice(to, 0, ...steps.splice(from, 1));
    change({ steps }, "steps");
  }

  function handleSubjectSaved(subject: SubjectOption, created: boolean) {
    setSubjectDraft(null);
    if (!created) return;
    setSubjects((current) => [...current, subject].sort(byName));
    change({ subjectId: subject.id }, "subject");
  }

  function handleExerciseSaved(exercise: SavedExercise) {
    setExercises((current) => [...current, exercise]);
    if (creating) changeStep(creating.stepKey, (step) => ({ exerciseIds: [...step.exerciseIds, exercise.id] }));
    setCreating(null);
  }

  function handleMockExamSaved(exam: MockExamOption) {
    setMockExams((current) => [...current, exam]);
    if (creating) {
      changeStep(creating.stepKey, () => ({ mockExamId: exam.id }));
      const position = draft.steps.findIndex(({ key }) => key === creating.stepKey) + 1;
      setNotice(`Simulado “${exam.title}” criado e colocado na etapa ${position}.`);
    }
    setCreating(null);
  }

  function showErrors(found: LearningPathErrors, message: string | null) {
    flushSync(() => {
      setErrors(found);
      setFormError(message);
      const invalid = Object.keys(found.stepErrors ?? {});
      setOpenSteps((current) => [...new Set([...current, ...invalid])]);
    });
    const form = formRef.current;
    const target = form?.querySelector<HTMLElement>('[aria-invalid="true"], [data-error="true"]') ?? form?.querySelector<HTMLElement>('[data-form-error="true"]');
    target?.scrollIntoView({ block: "center", behavior: "smooth" });
    target?.focus({ preventScroll: true });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateLearningPath(draft);
    if (hasLearningPathErrors(found)) {
      showErrors(found, "Revise os campos destacados.");
      return;
    }
    startTransition(async () => {
      const result = await saveLearningPathAction(pathId, draft);
      if (result) showErrors(result.errors, result.formError);
    });
  }

  function describe(step: StepDraft, index: number) {
    const exam = mockExams.find(({ id }) => id === step.mockExamId);
    const links = step.links.filter(({ url }) => url.trim()).length;
    const summary = {
      theory: [step.content.trim() && "Texto", links && (links === 1 ? "1 link" : `${links} links`)],
      exercises: [step.exerciseIds.length && exerciseCountLabel(step.exerciseIds.length)],
      mock_exam: [exam && exerciseCountLabel(exam.exerciseCount), exam?.minimumScore && `mínimo ${exam.minimumScore}%`],
    }[step.kind].filter(Boolean);
    const title = step.kind === "mock_exam" ? exam?.title : step.title.trim();
    return { name: title || `Etapa ${index + 1}`, summary: summary.join(" · ") || "Ainda vazia", blank: !title && summary.length === 0 };
  }

  const items = draft.steps.map((step, index) => ({ ...describe(step, index), key: step.key, step }));

  return (
    <>
      <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex max-w-3xl flex-col gap-6">
        {formError && (
          <div data-form-error="true" tabIndex={-1} className="outline-none">
            <Alert tone="error">{formError}</Alert>
          </div>
        )}
        <FormSection title="Sobre a trilha">
          <TextField
            label="Nome da trilha"
            name="title"
            value={draft.title}
            maxLength={PATH_LIMITS.title + 20}
            placeholder="Ex.: Trigonometria do zero"
            error={errors.title}
            disabled={pending}
            onChange={(event) => change({ title: event.target.value }, "title")}
          />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
            <SelectField
              label="Assunto"
              name="subjectId"
              value={draft.subjectId}
              error={errors.subject}
              disabled={pending}
              onChange={(event) => change({ subjectId: event.target.value }, "subject")}
            >
              <option value="">Escolha um assunto</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </SelectField>
            <Button variant="link" className="shrink-0 self-start sm:mt-6.5" disabled={pending} onClick={() => setSubjectDraft({ id: null, name: "", description: "" })}>
              Novo assunto
            </Button>
          </div>
          <TextAreaField
            label="Descrição"
            name="description"
            optional
            rows={3}
            value={draft.description}
            maxLength={PATH_LIMITS.description}
            error={errors.description}
            disabled={pending}
            onChange={(event) => change({ description: event.target.value }, "description")}
          />
        </FormSection>

        <FormSection title="Etapas" description="As etapas seguem esta ordem.">
          {notice && <Alert tone="success">{notice}</Alert>}
          {items.length > 0 && (
            <SortableList label="Etapas da trilha" items={items} disabled={pending} onMove={moveStep}>
              {({ step, name, summary, blank }, index, controls) => {
                const stepErrors = errors.stepErrors?.[step.key] ?? {};
                return (
                  <StepRow
                    id={`step-${step.key}`}
                    kind={step.kind}
                    name={name}
                    summary={summary}
                    index={index}
                    total={items.length}
                    open={openSteps.includes(step.key)}
                    blank={blank}
                    invalid={hasStepErrors(stepErrors)}
                    disabled={pending}
                    handle={controls.handle}
                    onToggle={() =>
                      setOpenSteps((current) => (current.includes(step.key) ? current.filter((key) => key !== step.key) : [...current, step.key]))
                    }
                    onMove={controls.move}
                    onRemove={() => change({ steps: draft.steps.filter(({ key }) => key !== step.key) }, "steps")}
                  >
                    <StepFields
                      step={step}
                      errors={stepErrors}
                      exercises={exercises}
                      mockExams={mockExams}
                      disabled={pending}
                      onChange={(patch) => changeStep(step.key, () => patch)}
                      onCreateExercise={() => setCreating({ kind: "exercise", stepKey: step.key })}
                      onCreateMockExam={() => setCreating({ kind: "mock_exam", stepKey: step.key })}
                    />
                  </StepRow>
                );
              }}
            </SortableList>
          )}
          <div role="group" aria-label="Adicionar etapa" className="flex flex-col gap-3">
            <p aria-hidden="true" className="font-medium text-ink">
              {items.length ? "Adicionar etapa" : "Comece pela primeira etapa"}
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {STEP_KINDS.map(({ value, label, description }) => (
                <div key={value}>
                  <Button
                    variant="secondary"
                    block
                    icon={<PlusIcon />}
                    aria-describedby={`add-${value}`}
                    disabled={pending || items.length >= PATH_LIMITS.steps}
                    onClick={() => addStep(value)}
                  >
                    {label}
                  </Button>
                  <p id={`add-${value}`} className="mt-1 text-sm text-muted">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
          {errors.steps && (
            <p data-error="true" tabIndex={-1} className="text-sm text-danger outline-none">
              {errors.steps}
            </p>
          )}
        </FormSection>

        <EditorFooter
          dirty={dirty}
          pending={pending}
          submitLabel={pathId ? "Salvar alterações" : "Criar trilha"}
          discardDescription="O que você mudou nesta trilha será perdido. Assuntos, exercícios e simulados criados aqui continuam salvos."
          cancelHref={leaveHref}
          onLeave={() => {
            setDirty(false);
            router.push(leaveHref);
          }}
        />
      </form>

      {/* Outside the path form: submit events of a nested form would bubble through the React tree. */}
      <SubjectFormDialog
        draft={subjectDraft}
        existingNames={subjects.map(({ name }) => name)}
        onClose={() => setSubjectDraft(null)}
        onSaved={handleSubjectSaved}
      />
      <Modal
        open={creating !== null}
        onClose={() => setCreating(null)}
        size="xl"
        locked
        title={creating?.kind === "mock_exam" ? "Novo simulado" : "Novo exercício"}
        description={`Fica salvo na sua lista e entra nesta etapa de ${STEP_KIND_LABELS[creating?.kind === "mock_exam" ? "mock_exam" : "exercises"].toLowerCase()}.`}
      >
        {creating?.kind === "mock_exam" && (
          <MockExamEditor
            mockExamId={null}
            initialDraft={emptyMockExamDraft()}
            exercises={exercises}
            embedded={{ onSaved: handleMockExamSaved, onCancel: () => setCreating(null) }}
          />
        )}
        {creating?.kind === "exercise" && (
          <ExerciseEditor
            exerciseId={null}
            initialDraft={{ ...emptyDraft(), subjectIds: draft.subjectId ? [draft.subjectId] : [] }}
            subjects={subjects}
            skillGroups={skillGroups}
            embedded={{ onSaved: handleExerciseSaved, onCancel: () => setCreating(null), submitLabel: "Criar exercício" }}
          />
        )}
      </Modal>
    </>
  );
}

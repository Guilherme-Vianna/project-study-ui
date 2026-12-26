"use client";

import { IconButton } from "@/components/ui/icon-button";
import { FormSection } from "@/components/ui/form-section";
import { EditorFooter } from "@/components/app/editor-footer";
import { useUnsavedWarning } from "@/components/app/use-unsaved-warning";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { ExerciseEditor } from "@/features/exercises/components/exercise-editor";
import { SubjectFormDialog, type SubjectDraft } from "@/features/subjects/components/subject-form-dialog";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { CloseIcon, PlusIcon } from "@/components/ui/icons";
import { Modal } from "@/components/ui/modal";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import type { SavedExercise } from "@/features/exercises/actions";
import { emptyDraft, formatHours } from "@/features/exercises/model";
import { savePlanAction } from "@/features/plans/actions";
import { exercisesInPlan, PLAN_LIMITS, type ExerciseOption, type PlanDraft, type SubjectOption } from "@/features/plans/model";
import { hasPlanErrors, validatePlan, weeklyTotal, type PlanErrors } from "@/features/plans/validation";
import type { SkillGroupOption } from "@/features/skills/model";
import { WeekdayPicker } from "./weekday-picker";

type PlanEditorProps = {
  planId: string | null;
  initialDraft: PlanDraft;
  subjects: SubjectOption[];
  exercises: ExerciseOption[];
  skillGroups?: SkillGroupOption[];
  cancelHref: string;
  assignedCount?: number;
};

export function PlanEditor({
  planId,
  initialDraft,
  subjects: initialSubjects,
  exercises: initialExercises,
  skillGroups = [],
  cancelHref,
  assignedCount = 0,
}: PlanEditorProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(initialDraft);
  const [subjects, setSubjects] = useState(initialSubjects);
  const [exercises, setExercises] = useState(initialExercises);
  const [errors, setErrors] = useState<PlanErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [subjectDraft, setSubjectDraft] = useState<SubjectDraft | null>(null);
  const [creatingExercise, setCreatingExercise] = useState(false);
  const [pending, startTransition] = useTransition();

  useUnsavedWarning(dirty && !pending);

  const subjectById = new Map(subjects.map((subject) => [subject.id, subject]));
  const planSubjectIds = draft.subjects.map((item) => item.subjectId);
  const unusedSubjects = subjects.filter((subject) => !planSubjectIds.includes(subject.id));
  const available = exercisesInPlan(exercises, planSubjectIds);
  const weekly = weeklyTotal(draft);

  function change(update: (current: PlanDraft) => PlanDraft) {
    setDraft(update);
    setDirty(true);
    setNotice(null);
  }

  function addSubjects(ids: string[]) {
    change((current) => ({
      ...current,
      subjects: [...current.subjects, ...ids.filter((id) => !current.subjects.some((item) => item.subjectId === id)).map((subjectId) => ({ subjectId, weeklyHours: "", weekdays: [] }))],
    }));
  }

  function updateSubject(subjectId: string, update: Partial<PlanDraft["subjects"][number]>) {
    change((current) => ({
      ...current,
      subjects: current.subjects.map((item) => (item.subjectId === subjectId ? { ...item, ...update } : item)),
    }));
    if ("weeklyHours" in update) {
      setErrors((current) => {
        const subjectHours = { ...current.subjectHours };
        delete subjectHours[subjectId];
        return { ...current, subjectHours, subjects: undefined };
      });
    }
  }

  function handleSubjectCreated(subject: { id: string; name: string }, created: boolean) {
    setSubjectDraft(null);
    if (!created) return;
    setSubjects((current) => [...current, subject].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")));
    addSubjects([subject.id]);
    setNotice(`Assunto “${subject.name}” criado e adicionado ao plano. Defina a meta semanal dele.`);
  }

  function handleExerciseCreated(exercise: SavedExercise) {
    setCreatingExercise(false);
    setExercises((current) => [...current, exercise]);
    const inPlan = exercise.subjects.some((subject) => planSubjectIds.includes(subject.id));
    setNotice(
      inPlan
        ? `Exercício “${exercise.title}” criado. Ele já aparece para os alunos do plano.`
        : `Exercício “${exercise.title}” criado, mas sem nenhum assunto do plano. Os alunos só veem exercícios com assuntos do plano.`,
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validatePlan(draft);
    flushSync(() => {
      setErrors(found);
      setFormError(hasPlanErrors(found) ? "Revise os campos destacados." : null);
    });
    if (hasPlanErrors(found)) {
      focusFirstError();
      return;
    }
    startTransition(async () => {
      const result = await savePlanAction(planId, draft);
      if (!result) return;
      flushSync(() => {
        setErrors(result.errors);
        setFormError(result.formError);
      });
      focusFirstError();
    });
  }

  function focusFirstError() {
    const form = formRef.current;
    const target =
      form?.querySelector<HTMLElement>('[aria-invalid="true"], [data-error="true"]') ?? form?.querySelector<HTMLElement>('[data-form-error="true"]');
    target?.scrollIntoView({ block: "center", behavior: "smooth" });
    target?.focus({ preventScroll: true });
  }

  return (
    <>
      <form ref={formRef} noValidate onSubmit={handleSubmit} className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-6">
          {formError && (
            <div data-form-error="true" tabIndex={-1} className="outline-none">
              <Alert tone="error">{formError}</Alert>
            </div>
          )}
          {notice && <Alert tone="success">{notice}</Alert>}
          {planId && assignedCount > 0 && (
            <Alert tone="info">
              Este plano está com {assignedCount} {assignedCount === 1 ? "aluno" : "alunos"}. As mudanças valem para todos; as respostas que
              eles já enviaram continuam contando.
            </Alert>
          )}

          <FormSection title="Sobre o plano">
            <TextField
              label="Nome do plano"
              name="title"
              value={draft.title}
              maxLength={PLAN_LIMITS.title + 20}
              placeholder="Ex.: Preparação ENEM — 1º bimestre"
              error={errors.title}
              disabled={pending}
              onChange={(event) => {
                change((current) => ({ ...current, title: event.target.value }));
                setErrors((current) => ({ ...current, title: undefined }));
              }}
            />
            <TextAreaField
              label="Descrição"
              name="description"
              optional
              value={draft.description}
              maxLength={PLAN_LIMITS.description}
              placeholder="Objetivo do plano, orientações para os alunos…"
              error={errors.description}
              disabled={pending}
              onChange={(event) => change((current) => ({ ...current, description: event.target.value }))}
            />
          </FormSection>

          <FormSection
            title="Assuntos e metas semanais"
            description="Quantas horas por semana o aluno deve estudar cada assunto. Os dias são uma sugestão."
          >
            {draft.subjects.length > 0 && (
              <ul className="flex flex-col divide-y divide-border border-y border-border">
                {draft.subjects.map((item) => {
                  const name = subjectById.get(item.subjectId)?.name ?? "Assunto removido";
                  return (
                    <li key={item.subjectId} className="flex flex-col gap-3 py-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="pt-2 font-semibold text-ink">{name}</p>
                        <IconButton
                          label={`Tirar ${name} do plano`}
                          disabled={pending}
                          onClick={() => change((current) => ({ ...current, subjects: current.subjects.filter((entry) => entry.subjectId !== item.subjectId) }))}
                        >
                          <CloseIcon />
                        </IconButton>
                      </div>
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                        <TextField
                          label="Horas por semana"
                          aria-label={`Horas por semana de ${name}`}
                          inputMode="decimal"
                          value={item.weeklyHours}
                          placeholder="Ex.: 3"
                          error={errors.subjectHours?.[item.subjectId]}
                          disabled={pending}
                          className="sm:w-44"
                          onChange={(event) => updateSubject(item.subjectId, { weeklyHours: event.target.value })}
                        />
                        <WeekdayPicker
                          label={`Dias sugeridos para ${name}`}
                          value={item.weekdays}
                          disabled={pending}
                          onChange={(weekdays) => updateSubject(item.subjectId, { weekdays })}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium text-ink">{draft.subjects.length ? "Adicionar mais assuntos" : "Escolha os assuntos do plano"}</p>
              <div className="flex flex-wrap gap-2">
                {unusedSubjects.map((subject) => (
                  <Button
                    key={subject.id}
                    disabled={pending || draft.subjects.length >= PLAN_LIMITS.subjects}
                    onClick={() => addSubjects([subject.id])}
                    variant="secondary"
                  >
                    <PlusIcon />
                    {subject.name}
                  </Button>
                ))}
                <Button
                  disabled={pending}
                  onClick={() => setSubjectDraft({ id: null, name: "", description: "" })}
                  variant="link"
                >
                  Novo assunto
                </Button>
              </div>
            </div>
            {errors.subjects && (
              <p data-error="true" tabIndex={-1} className="text-sm text-danger outline-none">
                {errors.subjects}
              </p>
            )}
          </FormSection>

          <FormSection
            title="Exercícios do plano"
            description="Entram sozinhos: o aluno vê todos os seus exercícios que tenham algum assunto do plano, inclusive os que você criar depois."
          >
            {planSubjectIds.length === 0 ? (
              <p className="text-sm text-muted">Escolha os assuntos para ver quais exercícios entram no plano.</p>
            ) : available.length === 0 ? (
              <Alert tone="info">Nenhum exercício seu usa esses assuntos ainda. Crie um para que os alunos tenham o que praticar.</Alert>
            ) : (
              <div className="flex flex-col gap-2">
                <p className="text-sm text-ink">
                  <strong>{available.length}</strong> {available.length === 1 ? "exercício disponível" : "exercícios disponíveis"} para os alunos:
                </p>
                <ul className="list-disc pl-5 text-sm text-ink">
                  {available.slice(0, 12).map((exercise) => (
                    <li key={exercise.id}>{exercise.title}</li>
                  ))}
                  {available.length > 12 && <li className="text-muted">e mais {available.length - 12}</li>}
                </ul>
              </div>
            )}
            <div>
              <Button variant="secondary" icon={<PlusIcon />} disabled={pending} onClick={() => setCreatingExercise(true)}>
                Criar exercício
              </Button>
            </div>
          </FormSection>

          <EditorFooter
            dirty={dirty}
            pending={pending}
            submitLabel={planId ? "Salvar alterações" : "Criar plano"}
            discardDescription="O que você mudou neste plano será perdido. Assuntos e exercícios criados aqui continuam salvos."
            cancelHref={cancelHref}
            onLeave={() => {
              setDirty(false);
              router.push(cancelHref);
            }}
          />
        </div>

        <aside aria-label="Resumo do plano" className="sticky top-6 hidden flex-col gap-4 rounded-card bg-surface shadow-card p-5 xl:flex">
          <p className="font-semibold text-ink">Resumo</p>
          <dl className="grid gap-4">
            <Stat label="Meta semanal" value={formatHours(weekly)} hint={`máx. ${PLAN_LIMITS.weeklyHours}h`} warn={weekly > PLAN_LIMITS.weeklyHours} />
            <Stat label="Assuntos" value={String(draft.subjects.length)} />
            <Stat label="Exercícios disponíveis" value={String(available.length)} />
          </dl>
          <p className="text-sm text-muted">
            Cada resposta do aluno soma horas em todos os assuntos do plano ligados ao exercício.
          </p>
        </aside>
      </form>

      <SubjectFormDialog
        draft={subjectDraft}
        existingNames={subjects.map((subject) => subject.name)}
        onClose={() => setSubjectDraft(null)}
        onSaved={handleSubjectCreated}
      />

      <Modal open={creatingExercise} onClose={() => setCreatingExercise(false)} size="xl" locked title="Novo exercício" description="Ele é salvo na sua lista de exercícios. Com um assunto do plano, já aparece para os alunos.">
        {creatingExercise && (
          <ExerciseEditor
            exerciseId={null}
            initialDraft={{ ...emptyDraft(), subjectIds: planSubjectIds.slice(0, 20) }}
            subjects={subjects}
            skillGroups={skillGroups}
            embedded={{
              onSaved: handleExerciseCreated,
              onCancel: () => setCreatingExercise(false),
              submitLabel: "Criar exercício",
            }}
          />
        )}
      </Modal>
    </>
  );
}

function Stat({ label, value, hint, warn = false }: { label: string; value: string; hint?: string; warn?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`font-display text-xl font-semibold tracking-tight ${warn ? "text-danger" : "text-ink"}`}>
        {value}
        {hint && <span className="ml-1 text-xs font-normal text-muted">{hint}</span>}
      </dd>
    </div>
  );
}

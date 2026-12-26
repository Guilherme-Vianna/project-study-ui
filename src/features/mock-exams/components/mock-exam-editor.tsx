"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { EditorFooter } from "@/components/app/editor-footer";
import { useUnsavedWarning } from "@/components/app/use-unsaved-warning";
import { Alert } from "@/components/ui/alert";
import { FormSection } from "@/components/ui/form-section";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { ExerciseListField } from "@/features/exercises/components/exercise-list-field";
import type { ExerciseListOption } from "@/features/exercises/model";
import { saveMockExamAction } from "@/features/mock-exams/actions";
import {
  hasMockExamErrors,
  MOCK_EXAM_LIMITS,
  validateMockExam,
  type MockExamDraft,
  type MockExamErrors,
  type MockExamOption,
} from "@/features/mock-exams/model";
import { MOCK_EXAMS_PATH } from "@/lib/routes";

type MockExamEditorProps = {
  mockExamId: string | null;
  initialDraft: MockExamDraft;
  exercises: ExerciseListOption[];
  embedded?: { onSaved: (mockExam: MockExamOption) => void; onCancel: () => void };
};

export function MockExamEditor({ mockExamId, initialDraft, exercises, embedded }: MockExamEditorProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(initialDraft);
  const [errors, setErrors] = useState<MockExamErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [pending, startTransition] = useTransition();
  const leaveHref = mockExamId ? `${MOCK_EXAMS_PATH}/${mockExamId}` : MOCK_EXAMS_PATH;
  useUnsavedWarning(dirty && !pending && !embedded);

  function update(patch: Partial<MockExamDraft>, field: keyof MockExamErrors) {
    setDraft((current) => ({ ...current, ...patch }));
    setDirty(true);
    setFormError(null);
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function showErrors(found: MockExamErrors, message: string | null) {
    flushSync(() => {
      setErrors(found);
      setFormError(message);
    });
    const form = formRef.current;
    const target = form?.querySelector<HTMLElement>('[aria-invalid="true"], [data-error="true"]') ?? form?.querySelector<HTMLElement>('[data-form-error="true"]');
    target?.scrollIntoView({ block: "center", behavior: "smooth" });
    target?.focus({ preventScroll: true });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateMockExam(draft);
    if (hasMockExamErrors(found)) {
      showErrors(found, "Revise os campos destacados.");
      return;
    }
    startTransition(async () => {
      const result = await saveMockExamAction(mockExamId, draft, { stay: Boolean(embedded) });
      if (!result) return;
      if (result.ok) embedded?.onSaved(result.mockExam);
      else showErrors(result.errors, result.formError);
    });
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex max-w-3xl flex-col gap-6">
      {formError && (
        <div data-form-error="true" tabIndex={-1} className="outline-none">
          <Alert tone="error">{formError}</Alert>
        </div>
      )}
      <FormSection title="Sobre o simulado">
        <TextField
          label="Nome do simulado"
          name="title"
          value={draft.title}
          maxLength={MOCK_EXAM_LIMITS.title + 20}
          placeholder="Ex.: Nivelamento"
          error={errors.title}
          disabled={pending}
          onChange={(event) => update({ title: event.target.value }, "title")}
        />
        <TextAreaField
          label="Descrição"
          name="description"
          optional
          rows={3}
          value={draft.description}
          maxLength={MOCK_EXAM_LIMITS.description}
          error={errors.description}
          disabled={pending}
          onChange={(event) => update({ description: event.target.value }, "description")}
        />
        <TextField
          label="Nota mínima"
          name="minimumScore"
          optional
          inputMode="numeric"
          value={draft.minimumScore}
          hint="De 1 a 100. Deixe em branco se não houver nota mínima."
          error={errors.minimumScore}
          disabled={pending}
          className="sm:max-w-xs"
          trailing="%"
          onChange={(event) => update({ minimumScore: event.target.value }, "minimumScore")}
        />
      </FormSection>
      <FormSection title="Exercícios do simulado">
        <ExerciseListField
          exercises={exercises}
          selected={draft.exerciseIds}
          max={MOCK_EXAM_LIMITS.exercises}
          error={errors.exercises}
          disabled={pending}
          onChange={(exerciseIds) => update({ exerciseIds }, "exercises")}
        />
      </FormSection>
      <EditorFooter
        dirty={dirty}
        pending={pending}
        submitLabel={mockExamId ? "Salvar alterações" : "Criar simulado"}
        discardDescription="O que você mudou neste simulado será perdido."
        cancelHref={embedded ? undefined : leaveHref}
        onLeave={() => {
          setDirty(false);
          if (embedded) embedded.onCancel();
          else router.push(leaveHref);
        }}
      />
    </form>
  );
}

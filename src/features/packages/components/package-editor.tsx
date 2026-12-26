"use client";

import { EditorFooter } from "@/components/app/editor-footer";
import { useRouter } from "next/navigation";
import { useUnsavedWarning } from "@/components/app/use-unsaved-warning";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { Alert } from "@/components/ui/alert";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { ExerciseListField } from "@/features/exercises/components/exercise-list-field";
import { FormSection } from "@/components/ui/form-section";
import type { ExerciseListOption } from "@/features/exercises/model";
import { savePackageAction } from "@/features/packages/actions";
import {
  exerciseCountLabel,
  hasPackageErrors,
  PACKAGE_LIMITS,
  validatePackage,
  type PackageDraft,
  type PackageErrors,
} from "@/features/packages/model";

type PackageEditorProps = {
  packageId: string | null;
  initialDraft: PackageDraft;
  exercises: ExerciseListOption[];
  cancelHref: string;
};

export function PackageEditor({ packageId, initialDraft, exercises, cancelHref }: PackageEditorProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [draft, setDraft] = useState(initialDraft);
  const [errors, setErrors] = useState<PackageErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [pending, startTransition] = useTransition();
  useUnsavedWarning(dirty && !pending);

  function update(patch: Partial<PackageDraft>, field?: keyof PackageErrors) {
    setDraft((current) => ({ ...current, ...patch }));
    setDirty(true);
    if (field) setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validatePackage(draft);
    flushSync(() => {
      setErrors(found);
      setFormError(hasPackageErrors(found) ? "Revise os campos destacados." : null);
    });
    if (hasPackageErrors(found)) {
      focusFirstError();
      return;
    }
    startTransition(async () => {
      setDirty(false);
      const result = await savePackageAction(packageId, draft);
      if (!result) return;
      setDirty(true);
      flushSync(() => {
        setErrors(result.errors);
        setFormError(result.formError);
      });
      focusFirstError();
    });
  }

  function focusFirstError() {
    const target =
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-error="true"]') ??
      formRef.current?.querySelector<HTMLElement>('[data-form-error="true"]');
    target?.focus();
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex max-w-3xl flex-col gap-6">
      {formError && (
        <div data-form-error="true" tabIndex={-1} className="outline-none">
          <Alert tone="error">{formError}</Alert>
        </div>
      )}

      <FormSection title="Pacote">
        <TextField
          label="Nome do pacote"
          name="title"
          value={draft.title}
          maxLength={PACKAGE_LIMITS.title + 20}
          placeholder="Ex.: Pacote de Nivelamento"
          hint="É o que o aluno vê na lista de pacotes."
          error={errors.title}
          disabled={pending}
          onChange={(event) => update({ title: event.target.value }, "title")}
        />
        <TextAreaField
          label="Descrição"
          name="description"
          optional
          value={draft.description}
          maxLength={PACKAGE_LIMITS.description}
          placeholder="Ex.: Responda estes exercícios na primeira semana para eu conhecer seu nível."
          error={errors.description}
          disabled={pending}
          rows={3}
          onChange={(event) => update({ description: event.target.value }, "description")}
        />
      </FormSection>

      <FormSection title="Exercícios do pacote" description="O aluno vê os exercícios nesta ordem.">
        <ExerciseListField
          exercises={exercises}
          selected={draft.exerciseIds}
          max={PACKAGE_LIMITS.exercises}
          error={errors.exercises}
          disabled={pending}
          onChange={(exerciseIds) => update({ exerciseIds }, "exercises")}
        />
      </FormSection>

      <EditorFooter
        dirty={dirty}
        pending={pending}
        submitLabel={packageId ? "Salvar alterações" : `Criar pacote${draft.exerciseIds.length ? ` com ${exerciseCountLabel(draft.exerciseIds.length)}` : ""}`}
        discardDescription="O que você mudou neste pacote será perdido."
        cancelHref={cancelHref}
        onLeave={() => {
          setDirty(false);
          router.push(cancelHref);
        }}
      />
    </form>
  );
}

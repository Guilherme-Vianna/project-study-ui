"use client";

import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { CloseIcon, PlusIcon } from "@/components/ui/icons";
import { SelectField } from "@/components/ui/select-field";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { ExerciseListField } from "@/features/exercises/components/exercise-list-field";
import type { ExerciseListOption } from "@/features/exercises/model";
import type { MockExamOption } from "@/features/mock-exams/model";
import { exerciseCountLabel } from "@/features/packages/model";
import { emptyLink, PATH_LIMITS, type LinkDraft, type StepDraft, type StepErrors } from "../model";

type StepFieldsProps = {
  step: StepDraft;
  errors: StepErrors;
  exercises: ExerciseListOption[];
  mockExams: MockExamOption[];
  disabled: boolean;
  onChange: (patch: Partial<StepDraft>) => void;
  onCreateExercise: () => void;
  onCreateMockExam: () => void;
};

export function StepFields(props: StepFieldsProps) {
  const { step, errors, disabled, onChange } = props;
  if (step.kind === "mock_exam") return <MockExamFields {...props} />;
  return (
    <>
      <TextField
        label="Título da etapa"
        value={step.title}
        maxLength={PATH_LIMITS.title + 20}
        placeholder={step.kind === "theory" ? "Ex.: O que é seno" : "Ex.: Pratique o básico"}
        error={errors.title}
        disabled={disabled}
        onChange={(event) => onChange({ title: event.target.value })}
      />
      {step.kind === "theory" ? (
        <TheoryFields {...props} />
      ) : (
        <ExerciseListField
          exercises={props.exercises}
          selected={step.exerciseIds}
          max={PATH_LIMITS.exercises}
          error={errors.exercises}
          disabled={disabled}
          onChange={(exerciseIds) => onChange({ exerciseIds })}
          onCreate={props.onCreateExercise}
        />
      )}
    </>
  );
}

function TheoryFields({ step, errors, disabled, onChange }: StepFieldsProps) {
  const updateLink = (key: string, patch: Partial<LinkDraft>) =>
    onChange({ links: step.links.map((link) => (link.key === key ? { ...link, ...patch } : link)) });

  return (
    <>
      <TextAreaField
        label="Texto"
        optional
        rows={5}
        value={step.content}
        maxLength={PATH_LIMITS.content}
        hint="Explique o conteúdo com as suas palavras."
        error={errors.content}
        disabled={disabled}
        onChange={(event) => onChange({ content: event.target.value })}
      />
      <div role="group" aria-label="Links de aulas" className="flex flex-col gap-4">
        <p aria-hidden="true" className="text-sm font-medium text-ink">
          Links de aulas
        </p>
        {step.links.map((link, index) => (
          <div key={link.key} className="flex items-start gap-2">
            <div className="grid min-w-0 flex-1 gap-4 sm:grid-cols-2">
              <TextField
                label="Endereço do link"
                type="url"
                inputMode="url"
                autoComplete="off"
                value={link.url}
                placeholder="https://…"
                error={errors.links?.[link.key]}
                disabled={disabled}
                onChange={(event) => updateLink(link.key, { url: event.target.value })}
              />
              <TextField
                label="Nome do link"
                optional
                value={link.title}
                maxLength={PATH_LIMITS.title}
                hint="Sem nome, mostramos o site."
                disabled={disabled}
                onChange={(event) => updateLink(link.key, { title: event.target.value })}
              />
            </div>
            <IconButton
              className="mt-6.5"
              label={`Remover link ${index + 1}`}
              disabled={disabled}
              onClick={() => onChange({ links: step.links.filter(({ key }) => key !== link.key) })}
            >
              <CloseIcon />
            </IconButton>
          </div>
        ))}
        <Button
          variant="link"
          className="self-start"
          icon={<PlusIcon />}
          disabled={disabled || step.links.length >= PATH_LIMITS.links}
          onClick={() => onChange({ links: [...step.links, emptyLink()] })}
        >
          Adicionar link
        </Button>
      </div>
    </>
  );
}

function MockExamFields({ step, errors, mockExams, disabled, onChange, onCreateMockExam }: StepFieldsProps) {
  if (mockExams.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p data-error={errors.mockExam ? "true" : undefined} tabIndex={-1} className={`text-sm outline-none ${errors.mockExam ? "text-danger" : "text-muted"}`}>
          Você ainda não tem simulados. Crie um aqui; sua trilha continua como está.
        </p>
        <Button variant="secondary" disabled={disabled} onClick={onCreateMockExam}>
          Criar simulado
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <SelectField
        label="Simulado"
        value={step.mockExamId}
        error={errors.mockExam}
        disabled={disabled}
        onChange={(event) => onChange({ mockExamId: event.target.value })}
      >
        <option value="">Escolha um simulado</option>
        {mockExams.map((exam) => (
          <option key={exam.id} value={exam.id}>
            {exam.title} · {exerciseCountLabel(exam.exerciseCount)}
          </option>
        ))}
      </SelectField>
      <Button variant="link" className="shrink-0 self-start sm:mt-6.5" disabled={disabled} onClick={onCreateMockExam}>
        Novo simulado
      </Button>
    </div>
  );
}

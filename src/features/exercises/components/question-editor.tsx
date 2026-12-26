"use client";

import { OrderControls } from "@/components/ui/order-controls";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import { Button } from "@/components/ui/button";
import { PlusIcon } from "@/components/ui/icons";
import { TextAreaField } from "@/components/ui/text-area-field";
import {
  emptyOption,
  EXERCISE_TYPE_LABELS,
  IMAGE_UPLOADS_ENABLED,
  LIMITS,
  optionLetter,
  type DraftImage,
  type DraftOption,
  type DraftQuestion,
  type ExerciseType,
} from "@/features/exercises/model";
import type { QuestionErrors } from "@/features/exercises/validation";
import { ImageThumb } from "./image-thumb";
import { ImageUploadButton } from "./image-upload-button";

type QuestionEditorProps = {
  question: DraftQuestion;
  number: number;
  total: number;
  errors: QuestionErrors | undefined;
  pending: boolean;
  onChange: (update: (current: DraftQuestion) => DraftQuestion, clear?: keyof QuestionErrors | "all") => void;
  onClearOptionError: (optionKey: string) => void;
  onMove: (delta: number) => void;
  onRemove: () => void;
  onUploaded: (image: DraftImage) => DraftImage;
  onReleaseImage: (imageId: string) => void;
  onUploadError: (message: string) => void;
};

const typeChoices: { value: ExerciseType; description: string }[] = [
  { value: "multiple_choice", description: "O aluno escolhe entre alternativas." },
  { value: "open_answer", description: "O aluno responde por extenso." },
];

export function QuestionEditor({
  question,
  number,
  total,
  errors,
  pending,
  onChange,
  onClearOptionError,
  onMove,
  onRemove,
  onUploaded,
  onReleaseImage,
  onUploadError,
}: QuestionEditorProps) {
  const multiple = question.type === "multiple_choice";
  const label = `Questão ${number}`;

  function setType(type: ExerciseType) {
    onChange(
      (current) => ({
        ...current,
        type,
        options: type === "multiple_choice" && current.options.length === 0 ? [emptyOption(), emptyOption(), emptyOption(), emptyOption()] : current.options,
      }),
      "all",
    );
  }

  function updateOption(key: string, update: Partial<DraftOption>) {
    onChange(
      (current) => ({ ...current, options: current.options.map((option) => (option.key === key ? { ...option, ...update } : option)) }),
      "isCorrect" in update ? "options" : undefined,
    );
    onClearOptionError(key);
  }

  function moveOption(index: number, delta: number) {
    onChange((current) => {
      const options = [...current.options];
      const [moved] = options.splice(index, 1);
      options.splice(index + delta, 0, moved);
      return { ...current, options };
    });
  }

  function removeOption(option: DraftOption) {
    if (option.image) onReleaseImage(option.image.imageId);
    onChange((current) => ({ ...current, options: current.options.filter((item) => item.key !== option.key) }));
  }

  return (
    <fieldset className="flex flex-col gap-4 rounded-card bg-surface shadow-card p-5 sm:p-6">
      <legend className="sr-only">{label}</legend>
      <div className="flex flex-wrap items-center gap-2">
        <p aria-hidden="true" className="font-display text-lg font-semibold tracking-tight text-ink">
          {label}
        </p>
        {total > 1 && (
          <OrderControls
            name={label.toLowerCase()}
            index={number - 1}
            total={total}
            disabled={pending}
            className="ml-auto"
            onMove={onMove}
            onRemove={onRemove}
          />
        )}
      </div>

      <RadioGroup
        aria-label={`Tipo da ${label.toLowerCase()}`}
        value={question.type}
        onChange={(event) => setType(event.target.value as ExerciseType)}
        className="gap-x-6 sm:flex-row"
      >
        {typeChoices.map((choice) => (
          <FormControlLabel
            key={choice.value}
            value={choice.value}
            disabled={pending}
            control={<Radio size="small" />}
            label={
              <>
                <span className="block text-ink">{EXERCISE_TYPE_LABELS[choice.value]}</span>
                <span className="block text-sm text-muted">{choice.description}</span>
              </>
            }
          />
        ))}
      </RadioGroup>

      <TextAreaField
        label="Pergunta"
        name={`question-${question.key}-statement`}
        optional={total === 1}
        value={question.statement}
        maxLength={LIMITS.text}
        placeholder="Ex.: Qual é o valor de sen 30°?"
        error={errors?.statement}
        disabled={pending}
        rows={3}
        onChange={(event) => {
          const statement = event.target.value;
          onChange((current) => ({ ...current, statement }), "statement");
        }}
      />

      {multiple ? (
        <div className="flex flex-col gap-3">
          <div>
            <p className="text-sm font-medium text-ink">Alternativas</p>
            <p className="text-sm text-muted">Marque uma ou mais corretas. O aluno só vê a resposta certa depois de responder.</p>
          </div>
          <ol className="flex flex-col divide-y divide-border border-y border-border">
            {question.options.map((option, index) => {
              const letter = optionLetter(index);
              return (
                <li key={option.key} className="flex flex-col gap-1 py-4">
                  <TextAreaField
                    label={`Alternativa ${letter}`}
                    aria-label={`${label}, alternativa ${letter}`}
                    value={option.text}
                    rows={1}
                    maxLength={LIMITS.text}
                    error={errors?.optionText?.[option.key]}
                    disabled={pending}
                    onChange={(event) => updateOption(option.key, { text: event.target.value })}
                  />
                  <div className="flex flex-wrap items-center gap-x-3">
                    <FormControlLabel
                      disabled={pending}
                      control={
                        <Checkbox size="small" color="success" checked={option.isCorrect} onChange={() => updateOption(option.key, { isCorrect: !option.isCorrect })} />
                      }
                      label="Resposta correta"
                    />
                    {option.image ? (
                      <span className="inline-flex items-center gap-2">
                        <ImageThumb url={option.image.url} alt={`Imagem da alternativa ${letter}`} className="size-12" />
                        <Button
                          variant="dangerLink"
                          disabled={pending}
                          onClick={() => {
                            if (option.image) onReleaseImage(option.image.imageId);
                            updateOption(option.key, { image: null });
                          }}
                        >
                          Remover imagem
                        </Button>
                      </span>
                    ) : (
                      IMAGE_UPLOADS_ENABLED && (
                        <ImageUploadButton
                          label="Imagem"
                          disabled={pending}
                          onUploaded={(image) => updateOption(option.key, { image: onUploaded(image) })}
                          onError={onUploadError}
                        />
                      )
                    )}
                    <OrderControls
                      name={`alternativa ${letter}`}
                      index={index}
                      total={question.options.length}
                      disabled={pending}
                      removeDisabled={question.options.length <= LIMITS.options.min}
                      className="ml-auto"
                      onMove={(delta) => moveOption(index, delta)}
                      onRemove={() => removeOption(option)}
                    />
                  </div>
                </li>
              );
            })}
          </ol>
          {errors?.options && (
            <p data-error="true" tabIndex={-1} className="text-sm text-danger outline-none">
              {errors.options}
            </p>
          )}
          <div>
            <Button
              variant="secondary"
              icon={<PlusIcon />}
              disabled={pending || question.options.length >= LIMITS.options.max}
              onClick={() => onChange((current) => ({ ...current, options: [...current.options, emptyOption()] }))}
            >
              Adicionar alternativa
            </Button>
            {question.options.length >= LIMITS.options.max && (
              <p className="mt-2 text-sm text-muted">Máximo de {LIMITS.options.max} alternativas.</p>
            )}
          </div>
        </div>
      ) : (
        <TextAreaField
          label="Resposta esperada"
          name={`question-${question.key}-expected`}
          optional
          value={question.expectedAnswer}
          maxLength={LIMITS.text}
          placeholder="Ex.: sen 30° = 1/2"
          hint="Só você vê. Ajuda a corrigir as respostas dos alunos."
          error={errors?.expectedAnswer}
          disabled={pending}
          onChange={(event) => {
            const expectedAnswer = event.target.value;
            onChange((current) => ({ ...current, expectedAnswer }), "expectedAnswer");
          }}
        />
      )}
    </fieldset>
  );
}

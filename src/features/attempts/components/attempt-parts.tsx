import { StatusText } from "@/components/ui/status-text";
import type { ReactNode } from "react";
import { ImageThumb } from "@/features/exercises/components/image-thumb";
import { REVIEW_STATUS_LABELS, type ReviewStatus } from "@/features/attempts/model";
import { optionLetter, type ImagePlacement } from "@/features/exercises/model";

const reviewTones = { pending: "waiting", approved: "success", rejected: "danger" } as const;

export function ReviewBadge({ status }: { status: ReviewStatus }) {
  return <StatusText tone={reviewTones[status]}>{REVIEW_STATUS_LABELS[status]}</StatusText>;
}

export function CorrectnessBadge({ isCorrect }: { isCorrect: boolean | null }) {
  if (isCorrect === null) return null;
  return isCorrect ? <StatusText tone="success">Acertou</StatusText> : <StatusText tone="danger">Errou</StatusText>;
}

type ImageLink = { placement: ImagePlacement; position: number; image: { id: string; url: string | null; originalFilename: string | null } };

export function ExerciseStatement({ statement, images }: { statement: string | null; images: ImageLink[] }) {
  const sorted = [...images].sort((a, b) => a.position - b.position);
  const inline = sorted.filter((link) => link.placement === "statement");
  const attachments = sorted.filter((link) => link.placement === "attachment");
  return (
    <div className="flex flex-col gap-4">
      {statement ? (
        <p className="whitespace-pre-wrap text-base leading-relaxed text-ink">{statement}</p>
      ) : (
        <p className="text-sm italic text-muted">Sem enunciado. Use o título e as imagens como guia.</p>
      )}
      {inline.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {inline.map((link, index) => (
            <ImageLinkThumb key={link.image.id} url={link.image.url} alt={link.image.originalFilename ?? `Imagem ${index + 1} do enunciado`} className="size-40 sm:size-56" />
          ))}
        </div>
      )}
      {attachments.length > 0 && (
        <div>
          <p className="text-sm font-medium text-ink">Anexos</p>
          <div className="mt-2 flex flex-wrap gap-3">
            {attachments.map((link, index) => (
              <ImageLinkThumb key={link.image.id} url={link.image.url} alt={link.image.originalFilename ?? `Anexo ${index + 1}`} className="size-24" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ImageLinkThumb({ url, alt, className }: { url: string | null; alt: string; className: string }) {
  if (!url) return <ImageThumb url={null} alt={alt} className={className} />;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      <ImageThumb url={url} alt={alt} className={className} />
    </a>
  );
}

type OptionView = { id: string; position: number; text: string | null; image: { url: string | null } | null };

export function AnsweredOptions({ options, selected, correct }: { options: OptionView[]; selected: string[]; correct: string[] }) {
  const sorted = [...options].sort((a, b) => a.position - b.position);
  return (
    <ol className="flex flex-col gap-2">
      {sorted.map((option, index) => {
        const isSelected = selected.includes(option.id);
        const isCorrect = correct.includes(option.id);
        const tone = isCorrect ? "border-success bg-success-soft" : isSelected ? "border-danger bg-danger-soft" : "border-border";
        const marks: ReactNode[] = [];
        if (isSelected) marks.push(<StatusText key="selected" tone={isCorrect ? "success" : "danger"}>Marcada</StatusText>);
        if (isCorrect) marks.push(<StatusText key="correct" tone="success">Correta</StatusText>);
        return (
          <li key={option.id} className={`flex items-start gap-3 rounded border p-3 ${tone}`}>
            <span
              aria-hidden="true"
              className={`w-5 shrink-0 font-semibold ${isCorrect ? "text-success" : isSelected ? "text-danger" : "text-muted"}`}
            >
              {optionLetter(index)}
            </span>
            <div className="min-w-0 flex-1">
              <span className="sr-only">Alternativa {optionLetter(index)}: </span>
              {option.text && <p className="whitespace-pre-wrap text-ink">{option.text}</p>}
              {option.image && <ImageThumb url={option.image.url} alt={`Imagem da alternativa ${optionLetter(index)}`} className="mt-2 size-24" />}
            </div>
            {marks.length > 0 && <div className="flex shrink-0 flex-col items-end gap-1">{marks}</div>}
          </li>
        );
      })}
    </ol>
  );
}

export function Feedback({ text }: { text: string }) {
  return (
    <div className="rounded bg-primary-soft px-4 py-3">
      <p className="text-sm font-semibold text-ink">Comentário do professor</p>
      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink">{text}</p>
    </div>
  );
}

type QuestionView = {
  id: string;
  position: number;
  type: "multiple_choice" | "open_answer";
  statement: string | null;
  expectedAnswer?: string | null;
  options: OptionView[];
};

type AnswerView = {
  questionId: string;
  position: number;
  answerText: string | null;
  selectedOptionIds: string[];
  correctOptionIds: string[];
  isCorrect: boolean | null;
};

export function AttemptAnswers({
  questions,
  answers,
  showExpected = false,
}: {
  questions: QuestionView[];
  answers: AnswerView[];
  showExpected?: boolean;
}) {
  const byQuestion = new Map(questions.map((question) => [question.id, question]));
  const sorted = [...answers].sort((a, b) => a.position - b.position);
  const several = sorted.length > 1;
  return (
    <ol className="flex flex-col gap-4">
      {sorted.map((answer, index) => {
        const question = byQuestion.get(answer.questionId);
        return (
          <li key={answer.questionId} className={several ? "flex flex-col gap-3 rounded border border-border p-4" : "flex flex-col gap-3"}>
            {several && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-ink">Questão {index + 1}</span>
                <CorrectnessBadge isCorrect={answer.isCorrect} />
              </div>
            )}
            {question?.statement && <p className="whitespace-pre-wrap text-sm text-ink">{question.statement}</p>}
            {!question ? (
              <p className="text-sm italic text-muted">Esta questão foi removida do exercício depois da resposta.</p>
            ) : question.type === "multiple_choice" ? (
              <AnsweredOptions options={question.options} selected={answer.selectedOptionIds} correct={answer.correctOptionIds} />
            ) : (
              <div className="rounded bg-canvas px-4 py-3">
                <p className="text-sm text-muted">Resposta</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-ink">{answer.answerText}</p>
              </div>
            )}
            {showExpected && question?.expectedAnswer && (
              <div className="rounded bg-success-soft px-4 py-3">
                <p className="text-sm text-success">Resposta esperada</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-ink">{question.expectedAnswer}</p>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

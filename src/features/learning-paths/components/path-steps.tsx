"use client";

import Step from "@mui/material/Step";
import StepContent from "@mui/material/StepContent";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";
import Link from "next/link";
import { OpenInNewIcon } from "@/components/ui/icons";
import { ExerciseSummaryList } from "@/features/exercises/components/exercise-summary-list";
import { minimumScoreLabel } from "@/features/mock-exams/model";
import { exerciseCountLabel } from "@/features/packages/model";
import { MOCK_EXAMS_PATH } from "@/lib/routes";
import { siteName } from "@/lib/url";
import { STEP_KIND_LABELS } from "../model";
import type { LearningPathStep } from "../types";

const linkClass = "font-medium text-primary underline-offset-4 hover:underline";

export function PathSteps({ steps }: { steps: LearningPathStep[] }) {
  return (
    <Stepper orientation="vertical" nonLinear>
      {steps.map((step) => (
        <Step key={step.id} active expanded>
          <StepLabel optional={<span className="text-sm text-muted">{STEP_KIND_LABELS[step.kind]}</span>}>
            <span className="text-base font-semibold">{step.kind === "mock_exam" ? step.mockExam.title : step.title}</span>
          </StepLabel>
          <StepContent>
            <div className="flex flex-col gap-3 pb-2">
              <StepBody step={step} />
            </div>
          </StepContent>
        </Step>
      ))}
    </Stepper>
  );
}

function StepBody({ step }: { step: LearningPathStep }) {
  if (step.kind === "mock_exam") {
    const { id, minimumScore, exerciseCount } = step.mockExam;
    return (
      <p className="text-ink">
        {exerciseCountLabel(exerciseCount)} · {minimumScoreLabel(minimumScore)} ·{" "}
        <Link href={`${MOCK_EXAMS_PATH}/${id}`} className={linkClass}>
          Abrir simulado
        </Link>
      </p>
    );
  }
  if (step.kind === "exercises") {
    if (step.exercises.length === 0) return <p className="text-muted">Esta etapa ficou sem exercícios. Edite a trilha para adicionar.</p>;
    return <ExerciseSummaryList exercises={step.exercises} />;
  }
  return (
    <>
      {step.content && <p className="max-w-2xl whitespace-pre-wrap text-ink">{step.content}</p>}
      {step.links.length > 0 && (
        <ul className="flex flex-col gap-1">
          {step.links.map((link) => (
            <li key={link.id}>
              <a href={link.url} target="_blank" rel="noopener noreferrer" className={`${linkClass} inline-flex items-center gap-1 break-words`}>
                {link.title ?? siteName(link.url)}
                <OpenInNewIcon className="size-4" />
                <span className="sr-only">(abre em outra aba)</span>
              </a>
              {link.title && <span className="ml-2 text-sm text-muted">{siteName(link.url)}</span>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

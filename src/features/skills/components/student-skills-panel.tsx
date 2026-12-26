"use client";

import { ProgressBar } from "@/components/ui/progress-bar";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Spinner } from "@/components/ui/spinner";
import { TextAreaField } from "@/components/ui/text-area-field";
import { SKILLS_PATH } from "@/lib/routes";
import {
  assessStudentSkillAction,
  loadSkillHistoryAction,
  removeStudentSkillAction,
  type SkillHistoryItem,
} from "@/features/skills/actions";
import { SKILL_LIMITS } from "@/features/skills/model";

export type AssessmentGroup = {
  id: string;
  name: string;
  levels: { id: string; name: string }[];
  skills: { id: string; name: string }[];
};

export type Assessment = { levelId: string; notes: string; updatedLabel: string };

type StudentSkillsPanelProps = {
  studentId: string;
  studentName: string;
  groups: AssessmentGroup[];
  assessments: Record<string, Assessment>;
};

export function StudentSkillsPanel({ studentId, studentName, groups, assessments }: StudentSkillsPanelProps) {
  const withSkills = groups.filter((group) => group.skills.length > 0);
  if (withSkills.length === 0) {
    return (
      <p className="text-sm text-muted">
        Você ainda não tem habilidades para avaliar.{" "}
        <Link href={`${SKILLS_PATH}/novo`} className="font-medium text-primary underline-offset-4 hover:underline">
          Crie um grupo de habilidades
        </Link>
        .
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      {withSkills.map((group) => (
        <div key={group.id} className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-ink">{group.name}</h3>
          <ul className="flex flex-col divide-y divide-border border-y border-border">
            {group.skills.map((skill) => (
              <SkillRow key={skill.id} studentId={studentId} studentName={studentName} skill={skill} levels={group.levels} assessment={assessments[skill.id]} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

type SkillRowProps = {
  studentId: string;
  studentName: string;
  skill: { id: string; name: string };
  levels: { id: string; name: string }[];
  assessment: Assessment | undefined;
};

function SkillRow({ studentId, studentName, skill, levels, assessment }: SkillRowProps) {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [levelId, setLevelId] = useState(assessment?.levelId ?? "");
  const [notes, setNotes] = useState(assessment?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [history, setHistory] = useState<SkillHistoryItem[] | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [loadingHistory, startHistory] = useTransition();

  const levelIndex = assessment ? levels.findIndex((level) => level.id === assessment.levelId) : -1;
  const current = levelIndex >= 0 ? levels[levelIndex] : null;

  function open() {
    setLevelId(assessment?.levelId ?? "");
    setNotes(assessment?.notes ?? "");
    setError(null);
    setSaved(false);
    setEditing(true);
  }

  function save() {
    if (!levelId) {
      setError("Escolha um nível.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await assessStudentSkillAction(studentId, skill.id, levelId, notes);
      if (result.ok) {
        setEditing(false);
        setSaved(true);
        setHistory(null);
        setHistoryOpen(false);
      } else setError(result.error);
    });
  }

  function toggleHistory() {
    if (historyOpen) {
      setHistoryOpen(false);
      return;
    }
    setHistoryOpen(true);
    if (history) return;
    startHistory(async () => {
      const result = await loadSkillHistoryAction(studentId, skill.id);
      if (result.ok) setHistory(result.items);
      else setError(result.error);
    });
  }

  return (
    <li className="flex flex-col gap-3 py-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="font-medium text-ink">{skill.name}</p>
          {current ? (
            <p className="text-sm text-muted">
              <span className="font-medium text-ink">{current.name}</span> · nível {levelIndex + 1} de {levels.length} · {assessment?.updatedLabel}
            </p>
          ) : (
            <p className="text-sm text-muted">Ainda não avaliada</p>
          )}
          {current && (
            <div className="mt-2 max-w-xs">
              <ProgressBar label={`Nível em ${skill.name}`} value={levelIndex + 1} max={levels.length} />
            </div>
          )}
        </div>
        {!editing && (
          <div className="flex flex-wrap items-center gap-1">
            <Button variant="link" onClick={open}>
              {assessment ? "Atualizar" : "Avaliar"}
            </Button>
            {assessment && (
              <Button variant="link" aria-expanded={historyOpen} onClick={toggleHistory}>
                Evolução
              </Button>
            )}
          </div>
        )}
      </div>
      {saved && !editing && <Alert tone="success">Avaliação salva. {studentName.split(" ")[0]} já vê o novo nível.</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      {assessment?.notes && !editing && <p className="whitespace-pre-wrap rounded bg-canvas px-3 py-2 text-sm text-ink">{assessment.notes}</p>}

      {editing && (
        <div className="flex flex-col gap-4 pb-2">
          <fieldset>
            <legend className="text-sm font-medium text-ink">Nível de {skill.name}</legend>
            <RadioGroup row name={`${id}-level`} value={levelId} onChange={(event) => setLevelId(event.target.value)}>
              {levels.map((level, index) => (
                <FormControlLabel key={level.id} value={level.id} disabled={pending} control={<Radio size="small" />} label={`${index + 1}. ${level.name}`} />
              ))}
            </RadioGroup>
          </fieldset>
          <TextAreaField
            label="Observações"
            optional
            name="notes"
            rows={3}
            value={notes}
            maxLength={SKILL_LIMITS.notes}
            placeholder="O que levou a este nível e o que treinar a seguir."
            hint="O aluno vê estas observações."
            disabled={pending}
            onChange={(event) => setNotes(event.target.value)}
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button block={false} loading={pending} loadingLabel="Salvando…" onClick={save}>
              Salvar avaliação
            </Button>
            <Button variant="secondary" disabled={pending} onClick={() => setEditing(false)}>
              Cancelar
            </Button>
            {assessment && (
              <ConfirmDialog
                title={`Remover a avaliação de ${skill.name}?`}
                description={`${studentName} deixa de ver esta habilidade. A evolução registrada continua no histórico.`}
                confirmLabel="Remover avaliação"
                pendingLabel="Removendo…"
                onConfirm={async () => {
                  const result = await removeStudentSkillAction(studentId, skill.id);
                  if (result.ok) setEditing(false);
                  return result;
                }}
                trigger={(openDialog) => (
                  <Button variant="dangerLink" className="sm:ml-auto" disabled={pending} onClick={openDialog}>
                    Remover avaliação
                  </Button>
                )}
              />
            )}
          </div>
        </div>
      )}

      {historyOpen && (
        <div className="pb-2">
          <p className="text-sm font-medium text-ink">Evolução de {skill.name}</p>
          {loadingHistory || !history ? (
            <p role="status" className="mt-2 inline-flex items-center gap-2 text-sm text-muted">
              <Spinner className="size-4" /> Carregando…
            </p>
          ) : history.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Sem registros.</p>
          ) : (
            <ol className="mt-2 flex flex-col gap-2 border-l-3 border-border pl-3">
              {history.map((entry) => (
                <li key={entry.id}>
                  <p className="text-sm text-ink">
                    {entry.removed ? "Avaliação removida" : <span className="font-medium">{entry.levelName}</span>}
                    <span className="text-muted"> · {entry.whenLabel}</span>
                  </p>
                  {entry.notes && !entry.removed && <p className="mt-0.5 whitespace-pre-wrap text-sm text-muted">{entry.notes}</p>}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </li>
  );
}

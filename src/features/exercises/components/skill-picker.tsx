"use client";

import Link from "next/link";
import { useId } from "react";
import { CheckRow } from "@/components/ui/check-row";
import { SKILLS_PATH } from "@/lib/routes";
import { LIMITS } from "@/features/exercises/model";
import type { SkillGroupOption } from "@/features/skills/model";

type SkillPickerProps = {
  groups: SkillGroupOption[];
  selected: string[];
  error?: string;
  disabled?: boolean;
  onChange: (ids: string[]) => void;
};

export function SkillPicker({ groups, selected, error, disabled = false, onChange }: SkillPickerProps) {
  const statusId = useId();
  const full = selected.length >= LIMITS.skills;
  const withSkills = groups.filter((group) => group.skills.length > 0);

  if (withSkills.length === 0) {
    return (
      <p className="text-sm text-muted">
        Você ainda não tem habilidades.{" "}
        <Link href={SKILLS_PATH} className="font-medium text-primary underline-offset-4 hover:underline">
          Cadastre habilidades
        </Link>{" "}
        (como Listening ou Speaking) para mostrar ao aluno o que cada exercício treina.
      </p>
    );
  }

  function toggle(skillId: string) {
    onChange(selected.includes(skillId) ? selected.filter((item) => item !== skillId) : [...selected, skillId]);
  }

  return (
    <div className="flex flex-col gap-3">
      {withSkills.map((group) => (
        <div key={group.id} role="group" aria-label={`Habilidades de ${group.name}`} aria-describedby={statusId}>
          <p className="text-sm text-muted">{group.name}</p>
          <div className="grid gap-x-4 sm:grid-cols-2">
            {group.skills.map((skill) => {
              const active = selected.includes(skill.id);
              return (
                <CheckRow key={skill.id} checked={active} disabled={disabled || (!active && full)} onChange={() => toggle(skill.id)}>
                  {skill.name}
                </CheckRow>
              );
            })}
          </div>
        </div>
      ))}
      <p id={statusId} className={`text-sm ${error ? "text-danger" : "text-muted"}`}>
        {error ??
          (selected.length
            ? `${selected.length} selecionada${selected.length > 1 ? "s" : ""}`
            : "Opcional. O aluno vê quais habilidades o exercício treina.")}
      </p>
    </div>
  );
}

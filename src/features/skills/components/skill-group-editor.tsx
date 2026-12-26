"use client";

import { OrderControls } from "@/components/ui/order-controls";
import { FormSection } from "@/components/ui/form-section";
import { EditorFooter } from "@/components/app/editor-footer";
import { useUnsavedWarning } from "@/components/app/use-unsaved-warning";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PlusIcon } from "@/components/ui/icons";
import { TextAreaField } from "@/components/ui/text-area-field";
import { TextField } from "@/components/ui/text-field";
import { SKILLS_PATH } from "@/lib/routes";
import { saveSkillGroupAction } from "@/features/skills/actions";
import {
  emptyItem,
  hasSkillGroupErrors,
  SKILL_LIMITS,
  validateSkillGroup,
  type SkillGroupDraft,
  type SkillGroupErrors,
  type SkillItemDraft,
} from "@/features/skills/model";

type SkillGroupEditorProps = { groupId: string | null; initialDraft: SkillGroupDraft; existingNames: string[] };

type ListKey = "levels" | "skills";

export function SkillGroupEditor({ groupId, initialDraft, existingNames }: SkillGroupEditorProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(initialDraft);
  const [errors, setErrors] = useState<SkillGroupErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [pending, startTransition] = useTransition();

  useUnsavedWarning(dirty && !pending);

  function change(update: (current: SkillGroupDraft) => SkillGroupDraft) {
    setDraft(update);
    setDirty(true);
  }

  function clearItemError(key: string) {
    setErrors((current) => {
      const items = { ...current.items };
      delete items[key];
      return { ...current, items };
    });
  }

  function updateItem(list: ListKey, key: string, name: string) {
    change((current) => ({ ...current, [list]: current[list].map((item) => (item.key === key ? { ...item, name } : item)) }));
    clearItemError(key);
  }

  function moveItem(list: ListKey, key: string, delta: number) {
    change((current) => {
      const items = [...current[list]];
      const index = items.findIndex((item) => item.key === key);
      const target = index + delta;
      if (index < 0 || target < 0 || target >= items.length) return current;
      [items[index], items[target]] = [items[target], items[index]];
      return { ...current, [list]: items };
    });
  }

  function addItem(list: ListKey) {
    const item = emptyItem();
    change((current) => ({ ...current, [list]: [...current[list], item] }));
    setErrors((current) => ({ ...current, [list]: undefined }));
    requestAnimationFrame(() => document.getElementById(`item-${item.key}`)?.focus());
  }

  function removeItem(list: ListKey, key: string) {
    change((current) => ({ ...current, [list]: current[list].filter((item) => item.key !== key) }));
    clearItemError(key);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateSkillGroup(draft, existingNames);
    flushSync(() => {
      setErrors(found);
      setFormError(hasSkillGroupErrors(found) ? "Revise os campos destacados." : null);
    });
    if (hasSkillGroupErrors(found)) {
      focusFirstError();
      return;
    }
    startTransition(async () => {
      const result = await saveSkillGroupAction(groupId, draft, existingNames);
      if (!result) return;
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
    target?.scrollIntoView({ block: "center", behavior: "smooth" });
    target?.focus({ preventScroll: true });
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="flex max-w-3xl flex-col gap-6">
      {formError && (
        <div data-form-error="true" tabIndex={-1} className="outline-none">
          <Alert tone="error">{formError}</Alert>
        </div>
      )}

      <FormSection title="Grupo">
        <TextField
          label="Nome do grupo"
          name="name"
          value={draft.name}
          maxLength={SKILL_LIMITS.name + 20}
          placeholder="Ex.: Inglês"
          error={errors.name}
          disabled={pending}
          onChange={(event) => {
            change((current) => ({ ...current, name: event.target.value }));
            setErrors((current) => ({ ...current, name: undefined }));
          }}
        />
        <TextAreaField
          label="Descrição"
          name="description"
          optional
          value={draft.description}
          maxLength={SKILL_LIMITS.description}
          placeholder="Como você avalia este grupo, critérios…"
          error={errors.description}
          disabled={pending}
          onChange={(event) => change((current) => ({ ...current, description: event.target.value }))}
        />
      </FormSection>

      <FormSection title="Níveis" description="Do mais básico ao mais avançado. Valem para todas as habilidades do grupo.">
        <ItemList
          list="levels"
          items={draft.levels}
          errors={errors.items}
          numbered
          pending={pending}
          noun="nível"
          minItems={SKILL_LIMITS.levels.min}
          onRename={updateItem}
          onMove={moveItem}
          onRemove={removeItem}
        />
        {errors.levels && (
          <p data-error="true" tabIndex={-1} className="text-sm text-danger outline-none">
            {errors.levels}
          </p>
        )}
        <div>
          <Button variant="secondary" icon={<PlusIcon />} disabled={pending || draft.levels.length >= SKILL_LIMITS.levels.max} onClick={() => addItem("levels")}>
            Adicionar nível
          </Button>
        </div>
      </FormSection>

      <FormSection title="Habilidades" description="O que você avalia em cada aluno, como Grammar, Speaking e Listening.">
        {draft.skills.length === 0 ? (
          <p className="text-sm text-muted">Nenhuma habilidade ainda.</p>
        ) : (
          <ItemList list="skills" items={draft.skills} errors={errors.items} pending={pending} noun="habilidade" onRename={updateItem} onMove={moveItem} onRemove={removeItem} />
        )}
        {errors.skills && (
          <p data-error="true" tabIndex={-1} className="text-sm text-danger outline-none">
            {errors.skills}
          </p>
        )}
        <div>
          <Button variant="secondary" icon={<PlusIcon />} disabled={pending || draft.skills.length >= SKILL_LIMITS.skills} onClick={() => addItem("skills")}>
            Adicionar habilidade
          </Button>
        </div>
        {groupId && (
          <p className="text-sm text-muted">Níveis e habilidades já usados em avaliações ou exercícios não podem ser removidos, só renomeados.</p>
        )}
      </FormSection>

      <EditorFooter
        dirty={dirty}
        pending={pending}
        submitLabel={groupId ? "Salvar alterações" : "Criar grupo"}
        discardDescription="O que você mudou neste grupo será perdido."
        cancelHref={SKILLS_PATH}
        onLeave={() => {
          setDirty(false);
          router.push(SKILLS_PATH);
        }}
      />
    </form>
  );
}

type ItemListProps = {
  list: ListKey;
  items: SkillItemDraft[];
  errors?: Record<string, string>;
  numbered?: boolean;
  pending: boolean;
  noun: string;
  minItems?: number;
  onRename: (list: ListKey, key: string, name: string) => void;
  onMove: (list: ListKey, key: string, delta: number) => void;
  onRemove: (list: ListKey, key: string) => void;
};

function ItemList({ list, items, errors, numbered = false, pending, noun, minItems = 0, onRename, onMove, onRemove }: ItemListProps) {
  const Tag = numbered ? "ol" : "ul";
  return (
    <Tag className="flex flex-col gap-4">
      {items.map((item, index) => {
        const error = errors?.[item.key];
        const label = item.name.trim() || `${noun} ${index + 1}`;
        return (
          <li key={item.key} className="flex items-start gap-2">
            <TextField
              id={`item-${item.key}`}
              label={`${noun === "nível" ? "Nome do nível" : "Nome da habilidade"} ${index + 1}`}
              value={item.name}
              maxLength={SKILL_LIMITS.name + 20}
              placeholder={numbered ? "Ex.: Intermediário" : "Ex.: Listening"}
              error={error}
              disabled={pending}
              className="min-w-0 flex-1"
              onChange={(event) => onRename(list, item.key, event.target.value)}
            />
            <OrderControls
              className="mt-6.5"
              name={label}
              index={index}
              total={items.length}
              disabled={pending}
              removeDisabled={items.length <= minItems}
              onMove={(delta) => onMove(list, item.key, delta)}
              onRemove={() => onRemove(list, item.key)}
            />
          </li>
        );
      })}
    </Tag>
  );
}

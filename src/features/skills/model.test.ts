import { describe, expect, it } from "vitest";
import { emptyItem, emptySkillGroupDraft, toSkillGroupPayload, validateSkillGroup, type SkillGroupDraft } from "./model";

function draft(overrides: Partial<SkillGroupDraft> = {}): SkillGroupDraft {
  return { ...emptySkillGroupDraft(), name: "Inglês", skills: [emptyItem("Listening")], ...overrides };
}

describe("validateSkillGroup", () => {

  it("flags blank levels and duplicated names ignoring case", () => {
    const blank = emptyItem();
    const duplicate = emptyItem("listening");
    const errors = validateSkillGroup(draft({ levels: [blank], skills: [emptyItem("Listening"), duplicate] }));
    expect(errors.items?.[blank.key]).toMatch(/nome/);
    expect(errors.items?.[duplicate.key]).toMatch(/já está na lista/);
  });
});

describe("toSkillGroupPayload", () => {
  it("keeps ids of existing items, drops blank new skills and nulls empty descriptions", () => {
    const payload = toSkillGroupPayload(
      draft({
        description: " ",
        levels: [{ key: "a", id: "l1", name: " Básico ", description: "" }],
        skills: [{ key: "b", id: null, name: "Speaking", description: "Fala" }, emptyItem()],
      }),
    );
    expect(payload).toEqual({
      name: "Inglês",
      description: null,
      levels: [{ id: "l1", name: "Básico", description: null }],
      skills: [{ name: "Speaking", description: "Fala" }],
    });
  });
});

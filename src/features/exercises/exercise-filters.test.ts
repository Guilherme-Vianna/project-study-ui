import { describe, expect, it } from "vitest";
import { filterExercises, NO_SUBJECT, type ExerciseItem } from "./exercise-filters";

const item = (id: string, title: string, overrides: Partial<ExerciseItem> = {}): ExerciseItem => ({
  id,
  title,
  types: ["multiple_choice"],
  questionCount: 1,
  statementPreview: null,
  subjects: [],
  skills: [],
  hoursLabel: null,
  imageCount: 0,
  updatedAt: `2026-10-0${id}`,
  updatedLabel: "",
  ...overrides,
});

const items = [
  item("1", "Seno de 30°", { subjects: [{ id: "s1", name: "Trigonometria" }] }),
  item("2", "Análise sintática", { types: ["open_answer"], statementPreview: "Identifique o sujeito" }),
  item("3", "Cosseno", { subjects: [{ id: "s1", name: "Trigonometria" }] }),
];

const ids = (result: ExerciseItem[]) => result.map((entry) => entry.id);
const base = { query: "", type: "all" as const, subjectId: "", sort: "recent" as const };

describe("filterExercises", () => {

  it("filters by type, subject and missing subject", () => {
    expect(ids(filterExercises(items, { ...base, type: "open_answer" }))).toEqual(["2"]);
    expect(ids(filterExercises(items, { ...base, subjectId: "s1" }))).toEqual(["3", "1"]);
    expect(ids(filterExercises(items, { ...base, subjectId: NO_SUBJECT }))).toEqual(["2"]);
  });
});

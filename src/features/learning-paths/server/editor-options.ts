import "server-only";
import { toExerciseListOptions } from "@/features/exercises/mappers";
import { listMyExercises } from "@/features/exercises/server/service";
import { toMockExamOptions } from "@/features/mock-exams/mappers";
import { listMockExams } from "@/features/mock-exams/server/service";
import { toSkillGroupOptions } from "@/features/skills/mappers";
import { listSkillGroups } from "@/features/skills/server/service";
import { listMySubjects } from "@/features/subjects/server/service";

/** Everything the teacher can put in a path, shared by the pages that create and edit one. */
export async function loadEditorOptions() {
  const [subjects, exercises, mockExams, skillGroups] = await Promise.all([listMySubjects(), listMyExercises(), listMockExams(), listSkillGroups()]);
  return {
    subjects: subjects.map(({ id, name }) => ({ id, name })),
    exercises: toExerciseListOptions(exercises),
    mockExams: toMockExamOptions(mockExams),
    skillGroups: toSkillGroupOptions(skillGroups),
  };
}

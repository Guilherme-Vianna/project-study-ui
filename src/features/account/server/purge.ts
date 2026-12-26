import "server-only";
import { eq, inArray, or, type SQL } from "drizzle-orm";
import type { UnitOfWork } from "@/server/db/unit-of-work";
import {
  enrollments,
  exerciseAttemptAnswers,
  exerciseAttempts,
  exerciseImages,
  exerciseOptions,
  exercisePackageItems,
  exercisePackageReleases,
  exercisePackages,
  exerciseQuestions,
  exercises,
  exerciseSkills,
  exerciseSubjects,
  images,
  learningPaths,
  learningPathStepExercises,
  learningPathStepLinks,
  learningPathSteps,
  mockExamItems,
  mockExams,
  skillGroups,
  skillLevels,
  skills,
  studentSkills,
  students,
  studyPlanAssignments,
  studyPlans,
  studyPlanSubjects,
  subjects,
  teacherInvites,
  teachers,
} from "@/server/db/schema";

async function deleteAttempts(uow: UnitOfWork, where: SQL) {
  const attempts = uow.tx.select({ id: exerciseAttempts.id }).from(exerciseAttempts).where(where);
  await uow.delete(exerciseAttemptAnswers, inArray(exerciseAttemptAnswers.attemptId, attempts));
  await uow.delete(exerciseAttempts, where);
}

/** Returns the storage objects left without a row, to be deleted after the commit. */
export async function purgeTeacher(uow: UnitOfWork, teacherId: string): Promise<string[]> {
  const { tx } = uow;
  const plans = tx.select({ id: studyPlans.id }).from(studyPlans).where(eq(studyPlans.teacherId, teacherId));
  const assignments = tx.select({ id: studyPlanAssignments.id }).from(studyPlanAssignments).where(inArray(studyPlanAssignments.planId, plans));
  const packages = tx.select({ id: exercisePackages.id }).from(exercisePackages).where(eq(exercisePackages.teacherId, teacherId));
  const owned = tx.select({ id: exercises.id }).from(exercises).where(eq(exercises.teacherId, teacherId));
  const exams = tx.select({ id: mockExams.id }).from(mockExams).where(eq(mockExams.teacherId, teacherId));
  const paths = tx.select({ id: learningPaths.id }).from(learningPaths).where(eq(learningPaths.teacherId, teacherId));
  const steps = tx.select({ id: learningPathSteps.id }).from(learningPathSteps).where(inArray(learningPathSteps.pathId, paths));
  const questions = tx.select({ id: exerciseQuestions.id }).from(exerciseQuestions).where(inArray(exerciseQuestions.exerciseId, owned));
  const groups = tx.select({ id: skillGroups.id }).from(skillGroups).where(eq(skillGroups.teacherId, teacherId));
  const groupSkills = tx.select({ id: skills.id }).from(skills).where(inArray(skills.groupId, groups));

  await deleteAttempts(uow, or(inArray(exerciseAttempts.assignmentId, assignments), inArray(exerciseAttempts.packageId, packages))!);
  await uow.delete(studyPlanAssignments, inArray(studyPlanAssignments.planId, plans));
  await uow.delete(studyPlanSubjects, inArray(studyPlanSubjects.planId, plans));
  await uow.delete(studyPlans, eq(studyPlans.teacherId, teacherId));
  await uow.delete(enrollments, eq(enrollments.teacherId, teacherId));
  await uow.delete(teacherInvites, eq(teacherInvites.teacherId, teacherId));
  await uow.delete(exercisePackageItems, inArray(exercisePackageItems.packageId, packages));
  await uow.delete(exercisePackageReleases, inArray(exercisePackageReleases.packageId, packages));
  await uow.delete(exercisePackages, eq(exercisePackages.teacherId, teacherId));
  await uow.delete(learningPathStepLinks, inArray(learningPathStepLinks.stepId, steps));
  await uow.delete(learningPathStepExercises, inArray(learningPathStepExercises.stepId, steps));
  await uow.delete(learningPathSteps, inArray(learningPathSteps.pathId, paths));
  await uow.delete(learningPaths, eq(learningPaths.teacherId, teacherId));
  await uow.delete(mockExamItems, inArray(mockExamItems.mockExamId, exams));
  await uow.delete(mockExams, eq(mockExams.teacherId, teacherId));
  await uow.delete(exerciseOptions, inArray(exerciseOptions.questionId, questions));
  await uow.delete(exerciseQuestions, inArray(exerciseQuestions.exerciseId, owned));
  await uow.delete(exerciseSubjects, inArray(exerciseSubjects.exerciseId, owned));
  await uow.delete(exerciseSkills, inArray(exerciseSkills.exerciseId, owned));
  await uow.delete(exerciseImages, inArray(exerciseImages.exerciseId, owned));
  await uow.delete(exercises, eq(exercises.teacherId, teacherId));
  await uow.delete(studentSkills, inArray(studentSkills.skillId, groupSkills));
  await uow.delete(skills, inArray(skills.groupId, groups));
  await uow.delete(skillLevels, inArray(skillLevels.groupId, groups));
  await uow.delete(skillGroups, eq(skillGroups.teacherId, teacherId));
  await uow.delete(subjects, eq(subjects.teacherId, teacherId));
  const removed = await uow.delete(images, eq(images.teacherId, teacherId));
  await uow.delete(teachers, eq(teachers.id, teacherId));
  return removed.map((image) => image.objectName);
}

export async function purgeStudent(uow: UnitOfWork, studentId: string): Promise<string[]> {
  await deleteAttempts(uow, eq(exerciseAttempts.studentId, studentId));
  await uow.delete(exercisePackageReleases, eq(exercisePackageReleases.studentId, studentId));
  await uow.delete(studyPlanAssignments, eq(studyPlanAssignments.studentId, studentId));
  await uow.delete(studentSkills, eq(studentSkills.studentId, studentId));
  await uow.delete(enrollments, eq(enrollments.studentId, studentId));
  await uow.delete(students, eq(students.id, studentId));
  return [];
}

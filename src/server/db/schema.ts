import { relations, sql } from "drizzle-orm";
import { boolean, date, integer, numeric, smallint, text, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { indexOn, instant, oneOf, references, rule, uniqueOn, versioned } from "./versioned";

const EXERCISE_TYPES = ["open_answer", "multiple_choice"] as const;
const IMAGE_PLACEMENTS = ["statement", "attachment"] as const;
const STEP_KINDS = ["theory", "exercises", "mock_exam"] as const;
const REVIEW_STATUSES = ["pending", "approved", "rejected"] as const;

const hours = (name: string) => numeric(name, { precision: 5, scale: 2, mode: "number" });

const profileColumns = () => ({
  firebaseUid: varchar("firebase_uid", { length: 128 }).notNull(),
  firstName: varchar("first_name", { length: 100 }),
  lastName: varchar("last_name", { length: 150 }),
  birthDate: date("birth_date", { mode: "string" }),
  postalCode: varchar("postal_code", { length: 8 }),
  mobilePhone: varchar("mobile_phone", { length: 16 }),
});

export const { table: teachers, history: teachersHistory } = versioned("teachers", profileColumns, (t) => [
  uniqueIndex("ix_teachers_firebase_uid").on(t.firebaseUid),
]);

export const { table: students, history: studentsHistory } = versioned("students", profileColumns, (t) => [
  uniqueIndex("ix_students_firebase_uid").on(t.firebaseUid),
]);

export const { table: teacherInvites, history: teacherInvitesHistory } = versioned(
  "teacher_invites",
  () => ({
    teacherId: uuid("teacher_id").notNull(),
    token: varchar("token", { length: 64 }).notNull(),
    expiresAt: instant("expires_at"),
    revokedAt: instant("revoked_at"),
  }),
  (t) => [
    references("teacher_invites", t.teacherId, () => teachers.id, "teachers"),
    indexOn("teacher_invites", t.teacherId),
    uniqueIndex("ix_teacher_invites_token").on(t.token),
  ],
);

export const { table: enrollments, history: enrollmentsHistory } = versioned(
  "enrollments",
  () => ({
    teacherId: uuid("teacher_id").notNull(),
    studentId: uuid("student_id").notNull(),
    inviteId: uuid("invite_id"),
  }),
  (t) => [
    references("enrollments", t.teacherId, () => teachers.id, "teachers"),
    references("enrollments", t.studentId, () => students.id, "students"),
    references("enrollments", t.inviteId, () => teacherInvites.id, "teacher_invites"),
    uniqueOn("enrollments", t.teacherId, t.studentId),
    indexOn("enrollments", t.studentId),
    indexOn("enrollments", t.inviteId),
  ],
);

export const { table: subjects, history: subjectsHistory } = versioned(
  "subjects",
  () => ({
    teacherId: uuid("teacher_id").notNull(),
    name: varchar("name", { length: 100 }).notNull(),
    description: text("description"),
  }),
  (t) => [
    references("subjects", t.teacherId, () => teachers.id, "teachers"),
    uniqueOn("subjects", t.teacherId, t.name),
  ],
);

export const { table: images, history: imagesHistory } = versioned(
  "images",
  () => ({
    teacherId: uuid("teacher_id").notNull(),
    objectName: varchar("object_name", { length: 255 }).notNull(),
    contentType: varchar("content_type", { length: 50 }).notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    originalFilename: varchar("original_filename", { length: 255 }),
  }),
  (t) => [
    references("images", t.teacherId, () => teachers.id, "teachers"),
    uniqueOn("images", t.objectName),
    indexOn("images", t.teacherId),
  ],
);

export const { table: skillGroups, history: skillGroupsHistory } = versioned(
  "skill_groups",
  () => ({
    teacherId: uuid("teacher_id").notNull(),
    name: varchar("name", { length: 100 }).notNull(),
    description: text("description"),
  }),
  (t) => [
    references("skill_groups", t.teacherId, () => teachers.id, "teachers"),
    uniqueOn("skill_groups", t.teacherId, t.name),
  ],
);

const skillGroupItemColumns = () => ({
  groupId: uuid("group_id").notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  position: integer("position").notNull(),
});

export const { table: skillLevels, history: skillLevelsHistory } = versioned("skill_levels", skillGroupItemColumns, (t) => [
  references("skill_levels", t.groupId, () => skillGroups.id, "skill_groups"),
  indexOn("skill_levels", t.groupId),
]);

export const { table: skills, history: skillsHistory } = versioned("skills", skillGroupItemColumns, (t) => [
  references("skills", t.groupId, () => skillGroups.id, "skill_groups"),
  indexOn("skills", t.groupId),
]);

export const { table: studentSkills, history: studentSkillsHistory } = versioned(
  "student_skills",
  () => ({
    studentId: uuid("student_id").notNull(),
    skillId: uuid("skill_id").notNull(),
    levelId: uuid("level_id").notNull(),
    notes: text("notes"),
  }),
  (t) => [
    references("student_skills", t.studentId, () => students.id, "students"),
    references("student_skills", t.skillId, () => skills.id, "skills"),
    references("student_skills", t.levelId, () => skillLevels.id, "skill_levels"),
    uniqueOn("student_skills", t.studentId, t.skillId),
    indexOn("student_skills", t.skillId),
    indexOn("student_skills", t.levelId),
  ],
);

export const { table: exercises, history: exercisesHistory } = versioned(
  "exercises",
  () => ({
    teacherId: uuid("teacher_id").notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    statement: text("statement"),
    estimatedHours: hours("estimated_hours"),
  }),
  (t) => [
    references("exercises", t.teacherId, () => teachers.id, "teachers"),
    indexOn("exercises", t.teacherId),
    rule("exercises", "estimated_hours", sql`estimated_hours > 0`),
  ],
);

export const { table: exerciseQuestions, history: exerciseQuestionsHistory } = versioned(
  "exercise_questions",
  () => ({
    exerciseId: uuid("exercise_id").notNull(),
    position: integer("position").notNull(),
    type: varchar("type", { length: 20, enum: EXERCISE_TYPES }).notNull(),
    statement: text("statement"),
    expectedAnswer: text("expected_answer"),
  }),
  (t) => [
    references("exercise_questions", t.exerciseId, () => exercises.id, "exercises"),
    uniqueOn("exercise_questions", t.exerciseId, t.position),
    oneOf("exercise_questions", t.type, [...EXERCISE_TYPES]),
  ],
);

export const { table: exerciseOptions, history: exerciseOptionsHistory } = versioned(
  "exercise_options",
  () => ({
    questionId: uuid("question_id").notNull(),
    position: integer("position").notNull(),
    text: text("text"),
    isCorrect: boolean("is_correct").notNull(),
    imageId: uuid("image_id"),
  }),
  (t) => [
    references("exercise_options", t.questionId, () => exerciseQuestions.id, "exercise_questions"),
    references("exercise_options", t.imageId, () => images.id, "images"),
    uniqueOn("exercise_options", t.questionId, t.position),
    indexOn("exercise_options", t.imageId),
  ],
);

export const { table: exerciseSubjects, history: exerciseSubjectsHistory } = versioned(
  "exercise_subjects",
  () => ({ exerciseId: uuid("exercise_id").notNull(), subjectId: uuid("subject_id").notNull() }),
  (t) => [
    references("exercise_subjects", t.exerciseId, () => exercises.id, "exercises"),
    references("exercise_subjects", t.subjectId, () => subjects.id, "subjects"),
    uniqueOn("exercise_subjects", t.exerciseId, t.subjectId),
    indexOn("exercise_subjects", t.subjectId),
  ],
);

export const { table: exerciseSkills, history: exerciseSkillsHistory } = versioned(
  "exercise_skills",
  () => ({ exerciseId: uuid("exercise_id").notNull(), skillId: uuid("skill_id").notNull() }),
  (t) => [
    references("exercise_skills", t.exerciseId, () => exercises.id, "exercises"),
    references("exercise_skills", t.skillId, () => skills.id, "skills"),
    uniqueOn("exercise_skills", t.exerciseId, t.skillId),
    indexOn("exercise_skills", t.skillId),
  ],
);

export const { table: exerciseImages, history: exerciseImagesHistory } = versioned(
  "exercise_images",
  () => ({
    exerciseId: uuid("exercise_id").notNull(),
    imageId: uuid("image_id").notNull(),
    placement: varchar("placement", { length: 20, enum: IMAGE_PLACEMENTS }).notNull(),
    position: integer("position").notNull(),
  }),
  (t) => [
    references("exercise_images", t.exerciseId, () => exercises.id, "exercises"),
    references("exercise_images", t.imageId, () => images.id, "images"),
    uniqueOn("exercise_images", t.exerciseId, t.imageId),
    indexOn("exercise_images", t.imageId),
    oneOf("exercise_images", t.placement, [...IMAGE_PLACEMENTS]),
  ],
);

export const { table: studyPlans, history: studyPlansHistory } = versioned(
  "study_plans",
  () => ({
    teacherId: uuid("teacher_id").notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
  }),
  (t) => [
    references("study_plans", t.teacherId, () => teachers.id, "teachers"),
    indexOn("study_plans", t.teacherId),
  ],
);

export const { table: studyPlanSubjects, history: studyPlanSubjectsHistory } = versioned(
  "study_plan_subjects",
  () => ({
    planId: uuid("plan_id").notNull(),
    subjectId: uuid("subject_id").notNull(),
    weeklyHours: hours("weekly_hours").notNull(),
    weekdays: smallint("weekdays").array().notNull(),
  }),
  (t) => [
    references("study_plan_subjects", t.planId, () => studyPlans.id, "study_plans"),
    references("study_plan_subjects", t.subjectId, () => subjects.id, "subjects"),
    uniqueOn("study_plan_subjects", t.planId, t.subjectId),
    indexOn("study_plan_subjects", t.subjectId),
    rule("study_plan_subjects", "weekly_hours", sql`weekly_hours > 0 AND weekly_hours <= 168`),
    rule("study_plan_subjects", "weekdays", sql`weekdays <@ ARRAY[1, 2, 3, 4, 5, 6, 7]::smallint[]`),
  ],
);

export const { table: studyPlanAssignments, history: studyPlanAssignmentsHistory } = versioned(
  "study_plan_assignments",
  () => ({
    planId: uuid("plan_id").notNull(),
    studentId: uuid("student_id").notNull(),
    endedAt: instant("ended_at"),
  }),
  (t) => [
    references("study_plan_assignments", t.planId, () => studyPlans.id, "study_plans"),
    references("study_plan_assignments", t.studentId, () => students.id, "students"),
    indexOn("study_plan_assignments", t.planId),
    indexOn("study_plan_assignments", t.studentId),
    uniqueIndex("uq_study_plan_assignments_active_student").on(t.studentId).where(sql`ended_at IS NULL`),
  ],
);

export const { table: exercisePackages, history: exercisePackagesHistory } = versioned(
  "exercise_packages",
  () => ({
    teacherId: uuid("teacher_id").notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
  }),
  (t) => [
    references("exercise_packages", t.teacherId, () => teachers.id, "teachers"),
    indexOn("exercise_packages", t.teacherId),
  ],
);

export const { table: exercisePackageItems, history: exercisePackageItemsHistory } = versioned(
  "exercise_package_items",
  () => ({
    packageId: uuid("package_id").notNull(),
    exerciseId: uuid("exercise_id").notNull(),
    position: integer("position").notNull(),
  }),
  (t) => [
    references("exercise_package_items", t.packageId, () => exercisePackages.id, "exercise_packages"),
    references("exercise_package_items", t.exerciseId, () => exercises.id, "exercises"),
    uniqueOn("exercise_package_items", t.packageId, t.exerciseId),
    indexOn("exercise_package_items", t.exerciseId),
  ],
);

export const { table: exercisePackageReleases, history: exercisePackageReleasesHistory } = versioned(
  "exercise_package_releases",
  () => ({
    packageId: uuid("package_id").notNull(),
    studentId: uuid("student_id").notNull(),
    releasedAt: instant("released_at").notNull(),
    revokedAt: instant("revoked_at"),
  }),
  (t) => [
    references("exercise_package_releases", t.packageId, () => exercisePackages.id, "exercise_packages"),
    references("exercise_package_releases", t.studentId, () => students.id, "students"),
    uniqueOn("exercise_package_releases", t.packageId, t.studentId),
    indexOn("exercise_package_releases", t.studentId),
  ],
);

export const { table: mockExams, history: mockExamsHistory } = versioned(
  "mock_exams",
  () => ({
    teacherId: uuid("teacher_id").notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
    minimumScore: smallint("minimum_score"),
  }),
  (t) => [
    references("mock_exams", t.teacherId, () => teachers.id, "teachers"),
    indexOn("mock_exams", t.teacherId),
    rule("mock_exams", "minimum_score", sql`minimum_score BETWEEN 1 AND 100`),
  ],
);

export const { table: mockExamItems, history: mockExamItemsHistory } = versioned(
  "mock_exam_items",
  () => ({
    mockExamId: uuid("mock_exam_id").notNull(),
    exerciseId: uuid("exercise_id").notNull(),
    position: integer("position").notNull(),
  }),
  (t) => [
    references("mock_exam_items", t.mockExamId, () => mockExams.id, "mock_exams"),
    references("mock_exam_items", t.exerciseId, () => exercises.id, "exercises"),
    uniqueOn("mock_exam_items", t.mockExamId, t.exerciseId),
    indexOn("mock_exam_items", t.exerciseId),
  ],
);

export const { table: learningPaths, history: learningPathsHistory } = versioned(
  "learning_paths",
  () => ({
    teacherId: uuid("teacher_id").notNull(),
    subjectId: uuid("subject_id").notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
  }),
  (t) => [
    references("learning_paths", t.teacherId, () => teachers.id, "teachers"),
    references("learning_paths", t.subjectId, () => subjects.id, "subjects"),
    indexOn("learning_paths", t.teacherId),
    indexOn("learning_paths", t.subjectId),
  ],
);

export const { table: learningPathSteps, history: learningPathStepsHistory } = versioned(
  "learning_path_steps",
  () => ({
    pathId: uuid("path_id").notNull(),
    position: integer("position").notNull(),
    kind: varchar("kind", { length: 20, enum: STEP_KINDS }).notNull(),
    title: varchar("title", { length: 200 }),
    content: text("content"),
    mockExamId: uuid("mock_exam_id"),
  }),
  (t) => [
    references("learning_path_steps", t.pathId, () => learningPaths.id, "learning_paths"),
    references("learning_path_steps", t.mockExamId, () => mockExams.id, "mock_exams"),
    indexOn("learning_path_steps", t.pathId),
    indexOn("learning_path_steps", t.mockExamId),
    oneOf("learning_path_steps", t.kind, [...STEP_KINDS]),
    rule("learning_path_steps", "title", sql`(kind = 'mock_exam') = (title IS NULL)`),
    rule("learning_path_steps", "content", sql`kind = 'theory' OR content IS NULL`),
    rule("learning_path_steps", "mock_exam", sql`(kind = 'mock_exam') = (mock_exam_id IS NOT NULL)`),
  ],
);

export const { table: learningPathStepLinks, history: learningPathStepLinksHistory } = versioned(
  "learning_path_step_links",
  () => ({
    stepId: uuid("step_id").notNull(),
    position: integer("position").notNull(),
    title: varchar("title", { length: 200 }),
    url: varchar("url", { length: 2048 }).notNull(),
  }),
  (t) => [
    references("learning_path_step_links", t.stepId, () => learningPathSteps.id, "learning_path_steps"),
    indexOn("learning_path_step_links", t.stepId),
    rule("learning_path_step_links", "url", sql`url ~* '^https?://'`),
  ],
);

export const { table: learningPathStepExercises, history: learningPathStepExercisesHistory } = versioned(
  "learning_path_step_exercises",
  () => ({
    stepId: uuid("step_id").notNull(),
    exerciseId: uuid("exercise_id").notNull(),
    position: integer("position").notNull(),
  }),
  (t) => [
    references("learning_path_step_exercises", t.stepId, () => learningPathSteps.id, "learning_path_steps"),
    references("learning_path_step_exercises", t.exerciseId, () => exercises.id, "exercises"),
    uniqueOn("learning_path_step_exercises", t.stepId, t.exerciseId),
    indexOn("learning_path_step_exercises", t.exerciseId),
  ],
);

export const { table: exerciseAttempts, history: exerciseAttemptsHistory } = versioned(
  "exercise_attempts",
  () => ({
    assignmentId: uuid("assignment_id"),
    packageId: uuid("package_id"),
    studentId: uuid("student_id").notNull(),
    exerciseId: uuid("exercise_id").notNull(),
    singleAttempt: boolean("single_attempt").notNull(),
    isCorrect: boolean("is_correct"),
    hours: hours("hours").notNull(),
    submittedAt: instant("submitted_at").notNull(),
    reviewStatus: varchar("review_status", { length: 20, enum: REVIEW_STATUSES }).notNull(),
    feedback: text("feedback"),
    reviewedAt: instant("reviewed_at"),
  }),
  (t) => [
    references("exercise_attempts", t.assignmentId, () => studyPlanAssignments.id, "study_plan_assignments"),
    references("exercise_attempts", t.packageId, () => exercisePackages.id, "exercise_packages"),
    references("exercise_attempts", t.studentId, () => students.id, "students"),
    references("exercise_attempts", t.exerciseId, () => exercises.id, "exercises"),
    indexOn("exercise_attempts", t.assignmentId),
    indexOn("exercise_attempts", t.packageId),
    indexOn("exercise_attempts", t.studentId),
    indexOn("exercise_attempts", t.exerciseId),
    oneOf("exercise_attempts", t.reviewStatus, [...REVIEW_STATUSES]),
    rule("exercise_attempts", "hours", sql`hours > 0`),
    rule("exercise_attempts", "context", sql`num_nonnulls(assignment_id, package_id) = 1`),
    uniqueIndex("uq_exercise_attempts_assignment_single")
      .on(t.assignmentId, t.exerciseId)
      .where(sql`single_attempt AND assignment_id IS NOT NULL`),
    uniqueIndex("uq_exercise_attempts_package_single")
      .on(t.packageId, t.studentId, t.exerciseId)
      .where(sql`single_attempt AND package_id IS NOT NULL`),
  ],
);

export const { table: exerciseAttemptAnswers, history: exerciseAttemptAnswersHistory } = versioned(
  "exercise_attempt_answers",
  () => ({
    attemptId: uuid("attempt_id").notNull(),
    questionId: uuid("question_id").notNull(),
    position: integer("position").notNull(),
    questionType: varchar("question_type", { length: 20, enum: EXERCISE_TYPES }).notNull(),
    answerText: text("answer_text"),
    selectedOptionIds: uuid("selected_option_ids").array().notNull(),
    correctOptionIds: uuid("correct_option_ids").array().notNull(),
    isCorrect: boolean("is_correct"),
  }),
  (t) => [
    references("exercise_attempt_answers", t.attemptId, () => exerciseAttempts.id, "exercise_attempts"),
    uniqueOn("exercise_attempt_answers", t.attemptId, t.questionId),
    oneOf("exercise_attempt_answers", t.questionType, [...EXERCISE_TYPES]),
  ],
);

export const skillGroupRelations = relations(skillGroups, ({ many }) => ({
  levels: many(skillLevels),
  skills: many(skills),
}));

export const skillLevelRelations = relations(skillLevels, ({ one }) => ({
  group: one(skillGroups, { fields: [skillLevels.groupId], references: [skillGroups.id] }),
}));

export const skillRelations = relations(skills, ({ one }) => ({
  group: one(skillGroups, { fields: [skills.groupId], references: [skillGroups.id] }),
}));

export const studentSkillRelations = relations(studentSkills, ({ one }) => ({
  skill: one(skills, { fields: [studentSkills.skillId], references: [skills.id] }),
  level: one(skillLevels, { fields: [studentSkills.levelId], references: [skillLevels.id] }),
}));

export const exerciseRelations = relations(exercises, ({ many }) => ({
  questions: many(exerciseQuestions),
  subjects: many(exerciseSubjects),
  skills: many(exerciseSkills),
  images: many(exerciseImages),
}));

export const exerciseQuestionRelations = relations(exerciseQuestions, ({ one, many }) => ({
  exercise: one(exercises, { fields: [exerciseQuestions.exerciseId], references: [exercises.id] }),
  options: many(exerciseOptions),
}));

export const exerciseOptionRelations = relations(exerciseOptions, ({ one }) => ({
  question: one(exerciseQuestions, { fields: [exerciseOptions.questionId], references: [exerciseQuestions.id] }),
  image: one(images, { fields: [exerciseOptions.imageId], references: [images.id] }),
}));

export const exerciseSubjectRelations = relations(exerciseSubjects, ({ one }) => ({
  exercise: one(exercises, { fields: [exerciseSubjects.exerciseId], references: [exercises.id] }),
  subject: one(subjects, { fields: [exerciseSubjects.subjectId], references: [subjects.id] }),
}));

export const exerciseSkillRelations = relations(exerciseSkills, ({ one }) => ({
  exercise: one(exercises, { fields: [exerciseSkills.exerciseId], references: [exercises.id] }),
  skill: one(skills, { fields: [exerciseSkills.skillId], references: [skills.id] }),
}));

export const exerciseImageRelations = relations(exerciseImages, ({ one }) => ({
  exercise: one(exercises, { fields: [exerciseImages.exerciseId], references: [exercises.id] }),
  image: one(images, { fields: [exerciseImages.imageId], references: [images.id] }),
}));

export const studyPlanRelations = relations(studyPlans, ({ one, many }) => ({
  teacher: one(teachers, { fields: [studyPlans.teacherId], references: [teachers.id] }),
  subjects: many(studyPlanSubjects),
}));

export const studyPlanSubjectRelations = relations(studyPlanSubjects, ({ one }) => ({
  plan: one(studyPlans, { fields: [studyPlanSubjects.planId], references: [studyPlans.id] }),
  subject: one(subjects, { fields: [studyPlanSubjects.subjectId], references: [subjects.id] }),
}));

export const exercisePackageRelations = relations(exercisePackages, ({ many }) => ({
  items: many(exercisePackageItems),
  releases: many(exercisePackageReleases),
}));

export const exercisePackageItemRelations = relations(exercisePackageItems, ({ one }) => ({
  package: one(exercisePackages, { fields: [exercisePackageItems.packageId], references: [exercisePackages.id] }),
  exercise: one(exercises, { fields: [exercisePackageItems.exerciseId], references: [exercises.id] }),
}));

export const exercisePackageReleaseRelations = relations(exercisePackageReleases, ({ one }) => ({
  package: one(exercisePackages, { fields: [exercisePackageReleases.packageId], references: [exercisePackages.id] }),
  student: one(students, { fields: [exercisePackageReleases.studentId], references: [students.id] }),
}));

export const exerciseAttemptRelations = relations(exerciseAttempts, ({ many }) => ({
  answers: many(exerciseAttemptAnswers),
}));

export const exerciseAttemptAnswerRelations = relations(exerciseAttemptAnswers, ({ one }) => ({
  attempt: one(exerciseAttempts, { fields: [exerciseAttemptAnswers.attemptId], references: [exerciseAttempts.id] }),
}));

export const mockExamRelations = relations(mockExams, ({ many }) => ({
  items: many(mockExamItems),
  steps: many(learningPathSteps),
}));

export const mockExamItemRelations = relations(mockExamItems, ({ one }) => ({
  mockExam: one(mockExams, { fields: [mockExamItems.mockExamId], references: [mockExams.id] }),
  exercise: one(exercises, { fields: [mockExamItems.exerciseId], references: [exercises.id] }),
}));

export const learningPathRelations = relations(learningPaths, ({ one, many }) => ({
  subject: one(subjects, { fields: [learningPaths.subjectId], references: [subjects.id] }),
  steps: many(learningPathSteps),
}));

export const learningPathStepRelations = relations(learningPathSteps, ({ one, many }) => ({
  path: one(learningPaths, { fields: [learningPathSteps.pathId], references: [learningPaths.id] }),
  mockExam: one(mockExams, { fields: [learningPathSteps.mockExamId], references: [mockExams.id] }),
  links: many(learningPathStepLinks),
  exercises: many(learningPathStepExercises),
}));

export const learningPathStepLinkRelations = relations(learningPathStepLinks, ({ one }) => ({
  step: one(learningPathSteps, { fields: [learningPathStepLinks.stepId], references: [learningPathSteps.id] }),
}));

export const learningPathStepExerciseRelations = relations(learningPathStepExercises, ({ one }) => ({
  step: one(learningPathSteps, { fields: [learningPathStepExercises.stepId], references: [learningPathSteps.id] }),
  exercise: one(exercises, { fields: [learningPathStepExercises.exerciseId], references: [exercises.id] }),
}));

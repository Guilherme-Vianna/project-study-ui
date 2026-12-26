CREATE TABLE "enrollments" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"teacher_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"invite_id" uuid,
	CONSTRAINT "pk_enrollments" PRIMARY KEY("id"),
	CONSTRAINT "uq_enrollments_teacher_id_student_id" UNIQUE("teacher_id","student_id")
);
--> statement-breakpoint
CREATE TABLE "enrollments_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"teacher_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"invite_id" uuid,
	CONSTRAINT "pk_enrollments_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_enrollments_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "exercise_attempt_answers" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"attempt_id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"question_type" varchar(20) NOT NULL,
	"answer_text" text,
	"selected_option_ids" uuid[] NOT NULL,
	"correct_option_ids" uuid[] NOT NULL,
	"is_correct" boolean,
	CONSTRAINT "pk_exercise_attempt_answers" PRIMARY KEY("id"),
	CONSTRAINT "uq_exercise_attempt_answers_attempt_id_question_id" UNIQUE("attempt_id","question_id"),
	CONSTRAINT "ck_exercise_attempt_answers_question_type" CHECK ("question_type" IN ('open_answer', 'multiple_choice'))
);
--> statement-breakpoint
CREATE TABLE "exercise_attempt_answers_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"attempt_id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"question_type" varchar(20) NOT NULL,
	"answer_text" text,
	"selected_option_ids" uuid[] NOT NULL,
	"correct_option_ids" uuid[] NOT NULL,
	"is_correct" boolean,
	CONSTRAINT "pk_exercise_attempt_answers_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_exercise_attempt_answers_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "exercise_attempts" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"assignment_id" uuid,
	"package_id" uuid,
	"student_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"single_attempt" boolean NOT NULL,
	"is_correct" boolean,
	"hours" numeric(5, 2) NOT NULL,
	"submitted_at" timestamp with time zone NOT NULL,
	"review_status" varchar(20) NOT NULL,
	"feedback" text,
	"reviewed_at" timestamp with time zone,
	CONSTRAINT "pk_exercise_attempts" PRIMARY KEY("id"),
	CONSTRAINT "ck_exercise_attempts_review_status" CHECK ("review_status" IN ('pending', 'approved', 'rejected')),
	CONSTRAINT "ck_exercise_attempts_hours" CHECK (hours > 0),
	CONSTRAINT "ck_exercise_attempts_context" CHECK (num_nonnulls(assignment_id, package_id) = 1)
);
--> statement-breakpoint
CREATE TABLE "exercise_attempts_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"assignment_id" uuid,
	"package_id" uuid,
	"student_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"single_attempt" boolean NOT NULL,
	"is_correct" boolean,
	"hours" numeric(5, 2) NOT NULL,
	"submitted_at" timestamp with time zone NOT NULL,
	"review_status" varchar(20) NOT NULL,
	"feedback" text,
	"reviewed_at" timestamp with time zone,
	CONSTRAINT "pk_exercise_attempts_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_exercise_attempts_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "exercise_images" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"exercise_id" uuid NOT NULL,
	"image_id" uuid NOT NULL,
	"placement" varchar(20) NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "pk_exercise_images" PRIMARY KEY("id"),
	CONSTRAINT "uq_exercise_images_exercise_id_image_id" UNIQUE("exercise_id","image_id"),
	CONSTRAINT "ck_exercise_images_placement" CHECK ("placement" IN ('statement', 'attachment'))
);
--> statement-breakpoint
CREATE TABLE "exercise_images_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"exercise_id" uuid NOT NULL,
	"image_id" uuid NOT NULL,
	"placement" varchar(20) NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "pk_exercise_images_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_exercise_images_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "exercise_options" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"question_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"text" text,
	"is_correct" boolean NOT NULL,
	"image_id" uuid,
	CONSTRAINT "pk_exercise_options" PRIMARY KEY("id"),
	CONSTRAINT "uq_exercise_options_question_id_position" UNIQUE("question_id","position")
);
--> statement-breakpoint
CREATE TABLE "exercise_options_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"question_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"text" text,
	"is_correct" boolean NOT NULL,
	"image_id" uuid,
	CONSTRAINT "pk_exercise_options_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_exercise_options_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "exercise_package_items" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"package_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "pk_exercise_package_items" PRIMARY KEY("id"),
	CONSTRAINT "uq_exercise_package_items_package_id_exercise_id" UNIQUE("package_id","exercise_id")
);
--> statement-breakpoint
CREATE TABLE "exercise_package_items_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"package_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "pk_exercise_package_items_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_exercise_package_items_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "exercise_package_releases" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"package_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"released_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "pk_exercise_package_releases" PRIMARY KEY("id"),
	CONSTRAINT "uq_exercise_package_releases_package_id_student_id" UNIQUE("package_id","student_id")
);
--> statement-breakpoint
CREATE TABLE "exercise_package_releases_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"package_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"released_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "pk_exercise_package_releases_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_exercise_package_releases_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "exercise_packages" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"teacher_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"description" text,
	CONSTRAINT "pk_exercise_packages" PRIMARY KEY("id")
);
--> statement-breakpoint
CREATE TABLE "exercise_packages_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"teacher_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"description" text,
	CONSTRAINT "pk_exercise_packages_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_exercise_packages_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "exercise_questions" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"exercise_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"type" varchar(20) NOT NULL,
	"statement" text,
	"expected_answer" text,
	CONSTRAINT "pk_exercise_questions" PRIMARY KEY("id"),
	CONSTRAINT "uq_exercise_questions_exercise_id_position" UNIQUE("exercise_id","position"),
	CONSTRAINT "ck_exercise_questions_type" CHECK ("type" IN ('open_answer', 'multiple_choice'))
);
--> statement-breakpoint
CREATE TABLE "exercise_questions_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"exercise_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"type" varchar(20) NOT NULL,
	"statement" text,
	"expected_answer" text,
	CONSTRAINT "pk_exercise_questions_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_exercise_questions_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "exercise_skills" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"exercise_id" uuid NOT NULL,
	"skill_id" uuid NOT NULL,
	CONSTRAINT "pk_exercise_skills" PRIMARY KEY("id"),
	CONSTRAINT "uq_exercise_skills_exercise_id_skill_id" UNIQUE("exercise_id","skill_id")
);
--> statement-breakpoint
CREATE TABLE "exercise_skills_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"exercise_id" uuid NOT NULL,
	"skill_id" uuid NOT NULL,
	CONSTRAINT "pk_exercise_skills_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_exercise_skills_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "exercise_subjects" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"exercise_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	CONSTRAINT "pk_exercise_subjects" PRIMARY KEY("id"),
	CONSTRAINT "uq_exercise_subjects_exercise_id_subject_id" UNIQUE("exercise_id","subject_id")
);
--> statement-breakpoint
CREATE TABLE "exercise_subjects_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"exercise_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	CONSTRAINT "pk_exercise_subjects_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_exercise_subjects_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "exercises" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"teacher_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"statement" text,
	"estimated_hours" numeric(5, 2),
	CONSTRAINT "pk_exercises" PRIMARY KEY("id"),
	CONSTRAINT "ck_exercises_estimated_hours" CHECK (estimated_hours > 0)
);
--> statement-breakpoint
CREATE TABLE "exercises_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"teacher_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"statement" text,
	"estimated_hours" numeric(5, 2),
	CONSTRAINT "pk_exercises_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_exercises_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "images" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"teacher_id" uuid NOT NULL,
	"object_name" varchar(255) NOT NULL,
	"content_type" varchar(50) NOT NULL,
	"size_bytes" integer NOT NULL,
	"original_filename" varchar(255),
	CONSTRAINT "pk_images" PRIMARY KEY("id"),
	CONSTRAINT "uq_images_object_name" UNIQUE("object_name")
);
--> statement-breakpoint
CREATE TABLE "images_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"teacher_id" uuid NOT NULL,
	"object_name" varchar(255) NOT NULL,
	"content_type" varchar(50) NOT NULL,
	"size_bytes" integer NOT NULL,
	"original_filename" varchar(255),
	CONSTRAINT "pk_images_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_images_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "skill_groups" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"teacher_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	CONSTRAINT "pk_skill_groups" PRIMARY KEY("id"),
	CONSTRAINT "uq_skill_groups_teacher_id_name" UNIQUE("teacher_id","name")
);
--> statement-breakpoint
CREATE TABLE "skill_groups_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"teacher_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	CONSTRAINT "pk_skill_groups_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_skill_groups_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "skill_levels" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"group_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"position" integer NOT NULL,
	CONSTRAINT "pk_skill_levels" PRIMARY KEY("id")
);
--> statement-breakpoint
CREATE TABLE "skill_levels_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"group_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"position" integer NOT NULL,
	CONSTRAINT "pk_skill_levels_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_skill_levels_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "skills" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"group_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"position" integer NOT NULL,
	CONSTRAINT "pk_skills" PRIMARY KEY("id")
);
--> statement-breakpoint
CREATE TABLE "skills_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"group_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"position" integer NOT NULL,
	CONSTRAINT "pk_skills_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_skills_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "student_skills" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"student_id" uuid NOT NULL,
	"skill_id" uuid NOT NULL,
	"level_id" uuid NOT NULL,
	"notes" text,
	CONSTRAINT "pk_student_skills" PRIMARY KEY("id"),
	CONSTRAINT "uq_student_skills_student_id_skill_id" UNIQUE("student_id","skill_id")
);
--> statement-breakpoint
CREATE TABLE "student_skills_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"student_id" uuid NOT NULL,
	"skill_id" uuid NOT NULL,
	"level_id" uuid NOT NULL,
	"notes" text,
	CONSTRAINT "pk_student_skills_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_student_skills_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "students" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"firebase_uid" varchar(128) NOT NULL,
	"first_name" varchar(100),
	"last_name" varchar(150),
	"birth_date" date,
	"postal_code" varchar(8),
	"mobile_phone" varchar(16),
	CONSTRAINT "pk_students" PRIMARY KEY("id")
);
--> statement-breakpoint
CREATE TABLE "students_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"firebase_uid" varchar(128) NOT NULL,
	"first_name" varchar(100),
	"last_name" varchar(150),
	"birth_date" date,
	"postal_code" varchar(8),
	"mobile_phone" varchar(16),
	CONSTRAINT "pk_students_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_students_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "study_plan_assignments" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"plan_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"ended_at" timestamp with time zone,
	CONSTRAINT "pk_study_plan_assignments" PRIMARY KEY("id")
);
--> statement-breakpoint
CREATE TABLE "study_plan_assignments_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"plan_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"ended_at" timestamp with time zone,
	CONSTRAINT "pk_study_plan_assignments_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_study_plan_assignments_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "study_plan_subjects" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"plan_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"weekly_hours" numeric(5, 2) NOT NULL,
	"weekdays" smallint[] NOT NULL,
	CONSTRAINT "pk_study_plan_subjects" PRIMARY KEY("id"),
	CONSTRAINT "uq_study_plan_subjects_plan_id_subject_id" UNIQUE("plan_id","subject_id"),
	CONSTRAINT "ck_study_plan_subjects_weekly_hours" CHECK (weekly_hours > 0 AND weekly_hours <= 168),
	CONSTRAINT "ck_study_plan_subjects_weekdays" CHECK (weekdays <@ ARRAY[1, 2, 3, 4, 5, 6, 7]::smallint[])
);
--> statement-breakpoint
CREATE TABLE "study_plan_subjects_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"plan_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"weekly_hours" numeric(5, 2) NOT NULL,
	"weekdays" smallint[] NOT NULL,
	CONSTRAINT "pk_study_plan_subjects_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_study_plan_subjects_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "study_plans" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"teacher_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"description" text,
	CONSTRAINT "pk_study_plans" PRIMARY KEY("id")
);
--> statement-breakpoint
CREATE TABLE "study_plans_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"teacher_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"description" text,
	CONSTRAINT "pk_study_plans_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_study_plans_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "subjects" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"teacher_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	CONSTRAINT "pk_subjects" PRIMARY KEY("id"),
	CONSTRAINT "uq_subjects_teacher_id_name" UNIQUE("teacher_id","name")
);
--> statement-breakpoint
CREATE TABLE "subjects_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"teacher_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	CONSTRAINT "pk_subjects_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_subjects_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "teacher_invites" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"teacher_id" uuid NOT NULL,
	"token" varchar(64) NOT NULL,
	"expires_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "pk_teacher_invites" PRIMARY KEY("id")
);
--> statement-breakpoint
CREATE TABLE "teacher_invites_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"teacher_id" uuid NOT NULL,
	"token" varchar(64) NOT NULL,
	"expires_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "pk_teacher_invites_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_teacher_invites_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "teachers" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"firebase_uid" varchar(128) NOT NULL,
	"first_name" varchar(100),
	"last_name" varchar(150),
	"birth_date" date,
	"postal_code" varchar(8),
	"mobile_phone" varchar(16),
	CONSTRAINT "pk_teachers" PRIMARY KEY("id")
);
--> statement-breakpoint
CREATE TABLE "teachers_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"firebase_uid" varchar(128) NOT NULL,
	"first_name" varchar(100),
	"last_name" varchar(150),
	"birth_date" date,
	"postal_code" varchar(8),
	"mobile_phone" varchar(16),
	CONSTRAINT "pk_teachers_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_teachers_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "fk_enrollments_teacher_id_teachers" FOREIGN KEY ("teacher_id") REFERENCES "public"."teachers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "fk_enrollments_student_id_students" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "fk_enrollments_invite_id_teacher_invites" FOREIGN KEY ("invite_id") REFERENCES "public"."teacher_invites"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_attempt_answers" ADD CONSTRAINT "fk_exercise_attempt_answers_attempt_id_exercise_attempts" FOREIGN KEY ("attempt_id") REFERENCES "public"."exercise_attempts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_attempts" ADD CONSTRAINT "fk_exercise_attempts_assignment_id_study_plan_assignments" FOREIGN KEY ("assignment_id") REFERENCES "public"."study_plan_assignments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_attempts" ADD CONSTRAINT "fk_exercise_attempts_package_id_exercise_packages" FOREIGN KEY ("package_id") REFERENCES "public"."exercise_packages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_attempts" ADD CONSTRAINT "fk_exercise_attempts_student_id_students" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_attempts" ADD CONSTRAINT "fk_exercise_attempts_exercise_id_exercises" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_images" ADD CONSTRAINT "fk_exercise_images_exercise_id_exercises" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_images" ADD CONSTRAINT "fk_exercise_images_image_id_images" FOREIGN KEY ("image_id") REFERENCES "public"."images"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_options" ADD CONSTRAINT "fk_exercise_options_question_id_exercise_questions" FOREIGN KEY ("question_id") REFERENCES "public"."exercise_questions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_options" ADD CONSTRAINT "fk_exercise_options_image_id_images" FOREIGN KEY ("image_id") REFERENCES "public"."images"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_package_items" ADD CONSTRAINT "fk_exercise_package_items_package_id_exercise_packages" FOREIGN KEY ("package_id") REFERENCES "public"."exercise_packages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_package_items" ADD CONSTRAINT "fk_exercise_package_items_exercise_id_exercises" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_package_releases" ADD CONSTRAINT "fk_exercise_package_releases_package_id_exercise_packages" FOREIGN KEY ("package_id") REFERENCES "public"."exercise_packages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_package_releases" ADD CONSTRAINT "fk_exercise_package_releases_student_id_students" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_packages" ADD CONSTRAINT "fk_exercise_packages_teacher_id_teachers" FOREIGN KEY ("teacher_id") REFERENCES "public"."teachers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_questions" ADD CONSTRAINT "fk_exercise_questions_exercise_id_exercises" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_skills" ADD CONSTRAINT "fk_exercise_skills_exercise_id_exercises" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_skills" ADD CONSTRAINT "fk_exercise_skills_skill_id_skills" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_subjects" ADD CONSTRAINT "fk_exercise_subjects_exercise_id_exercises" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_subjects" ADD CONSTRAINT "fk_exercise_subjects_subject_id_subjects" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "fk_exercises_teacher_id_teachers" FOREIGN KEY ("teacher_id") REFERENCES "public"."teachers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "images" ADD CONSTRAINT "fk_images_teacher_id_teachers" FOREIGN KEY ("teacher_id") REFERENCES "public"."teachers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "skill_groups" ADD CONSTRAINT "fk_skill_groups_teacher_id_teachers" FOREIGN KEY ("teacher_id") REFERENCES "public"."teachers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "skill_levels" ADD CONSTRAINT "fk_skill_levels_group_id_skill_groups" FOREIGN KEY ("group_id") REFERENCES "public"."skill_groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "skills" ADD CONSTRAINT "fk_skills_group_id_skill_groups" FOREIGN KEY ("group_id") REFERENCES "public"."skill_groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_skills" ADD CONSTRAINT "fk_student_skills_student_id_students" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_skills" ADD CONSTRAINT "fk_student_skills_skill_id_skills" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_skills" ADD CONSTRAINT "fk_student_skills_level_id_skill_levels" FOREIGN KEY ("level_id") REFERENCES "public"."skill_levels"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_plan_assignments" ADD CONSTRAINT "fk_study_plan_assignments_plan_id_study_plans" FOREIGN KEY ("plan_id") REFERENCES "public"."study_plans"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_plan_assignments" ADD CONSTRAINT "fk_study_plan_assignments_student_id_students" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_plan_subjects" ADD CONSTRAINT "fk_study_plan_subjects_plan_id_study_plans" FOREIGN KEY ("plan_id") REFERENCES "public"."study_plans"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_plan_subjects" ADD CONSTRAINT "fk_study_plan_subjects_subject_id_subjects" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_plans" ADD CONSTRAINT "fk_study_plans_teacher_id_teachers" FOREIGN KEY ("teacher_id") REFERENCES "public"."teachers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subjects" ADD CONSTRAINT "fk_subjects_teacher_id_teachers" FOREIGN KEY ("teacher_id") REFERENCES "public"."teachers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teacher_invites" ADD CONSTRAINT "fk_teacher_invites_teacher_id_teachers" FOREIGN KEY ("teacher_id") REFERENCES "public"."teachers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ix_enrollments_student_id" ON "enrollments" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "ix_enrollments_invite_id" ON "enrollments" USING btree ("invite_id");--> statement-breakpoint
CREATE INDEX "ix_enrollments_history_id_valid_from" ON "enrollments_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_exercise_attempt_answers_history_id_valid_from" ON "exercise_attempt_answers_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_exercise_attempts_assignment_id" ON "exercise_attempts" USING btree ("assignment_id");--> statement-breakpoint
CREATE INDEX "ix_exercise_attempts_package_id" ON "exercise_attempts" USING btree ("package_id");--> statement-breakpoint
CREATE INDEX "ix_exercise_attempts_student_id" ON "exercise_attempts" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "ix_exercise_attempts_exercise_id" ON "exercise_attempts" USING btree ("exercise_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_exercise_attempts_assignment_single" ON "exercise_attempts" USING btree ("assignment_id","exercise_id") WHERE single_attempt AND assignment_id IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_exercise_attempts_package_single" ON "exercise_attempts" USING btree ("package_id","student_id","exercise_id") WHERE single_attempt AND package_id IS NOT NULL;--> statement-breakpoint
CREATE INDEX "ix_exercise_attempts_history_id_valid_from" ON "exercise_attempts_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_exercise_images_image_id" ON "exercise_images" USING btree ("image_id");--> statement-breakpoint
CREATE INDEX "ix_exercise_images_history_id_valid_from" ON "exercise_images_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_exercise_options_image_id" ON "exercise_options" USING btree ("image_id");--> statement-breakpoint
CREATE INDEX "ix_exercise_options_history_id_valid_from" ON "exercise_options_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_exercise_package_items_exercise_id" ON "exercise_package_items" USING btree ("exercise_id");--> statement-breakpoint
CREATE INDEX "ix_exercise_package_items_history_id_valid_from" ON "exercise_package_items_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_exercise_package_releases_student_id" ON "exercise_package_releases" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "ix_exercise_package_releases_history_id_valid_from" ON "exercise_package_releases_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_exercise_packages_teacher_id" ON "exercise_packages" USING btree ("teacher_id");--> statement-breakpoint
CREATE INDEX "ix_exercise_packages_history_id_valid_from" ON "exercise_packages_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_exercise_questions_history_id_valid_from" ON "exercise_questions_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_exercise_skills_skill_id" ON "exercise_skills" USING btree ("skill_id");--> statement-breakpoint
CREATE INDEX "ix_exercise_skills_history_id_valid_from" ON "exercise_skills_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_exercise_subjects_subject_id" ON "exercise_subjects" USING btree ("subject_id");--> statement-breakpoint
CREATE INDEX "ix_exercise_subjects_history_id_valid_from" ON "exercise_subjects_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_exercises_teacher_id" ON "exercises" USING btree ("teacher_id");--> statement-breakpoint
CREATE INDEX "ix_exercises_history_id_valid_from" ON "exercises_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_images_teacher_id" ON "images" USING btree ("teacher_id");--> statement-breakpoint
CREATE INDEX "ix_images_history_id_valid_from" ON "images_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_skill_groups_history_id_valid_from" ON "skill_groups_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_skill_levels_group_id" ON "skill_levels" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "ix_skill_levels_history_id_valid_from" ON "skill_levels_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_skills_group_id" ON "skills" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "ix_skills_history_id_valid_from" ON "skills_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_student_skills_skill_id" ON "student_skills" USING btree ("skill_id");--> statement-breakpoint
CREATE INDEX "ix_student_skills_level_id" ON "student_skills" USING btree ("level_id");--> statement-breakpoint
CREATE INDEX "ix_student_skills_history_id_valid_from" ON "student_skills_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE UNIQUE INDEX "ix_students_firebase_uid" ON "students" USING btree ("firebase_uid");--> statement-breakpoint
CREATE INDEX "ix_students_history_id_valid_from" ON "students_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_study_plan_assignments_plan_id" ON "study_plan_assignments" USING btree ("plan_id");--> statement-breakpoint
CREATE INDEX "ix_study_plan_assignments_student_id" ON "study_plan_assignments" USING btree ("student_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_study_plan_assignments_active_student" ON "study_plan_assignments" USING btree ("student_id") WHERE ended_at IS NULL;--> statement-breakpoint
CREATE INDEX "ix_study_plan_assignments_history_id_valid_from" ON "study_plan_assignments_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_study_plan_subjects_subject_id" ON "study_plan_subjects" USING btree ("subject_id");--> statement-breakpoint
CREATE INDEX "ix_study_plan_subjects_history_id_valid_from" ON "study_plan_subjects_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_study_plans_teacher_id" ON "study_plans" USING btree ("teacher_id");--> statement-breakpoint
CREATE INDEX "ix_study_plans_history_id_valid_from" ON "study_plans_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_subjects_history_id_valid_from" ON "subjects_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_teacher_invites_teacher_id" ON "teacher_invites" USING btree ("teacher_id");--> statement-breakpoint
CREATE UNIQUE INDEX "ix_teacher_invites_token" ON "teacher_invites" USING btree ("token");--> statement-breakpoint
CREATE INDEX "ix_teacher_invites_history_id_valid_from" ON "teacher_invites_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE UNIQUE INDEX "ix_teachers_firebase_uid" ON "teachers" USING btree ("firebase_uid");--> statement-breakpoint
CREATE INDEX "ix_teachers_history_id_valid_from" ON "teachers_history" USING btree ("id","valid_from");
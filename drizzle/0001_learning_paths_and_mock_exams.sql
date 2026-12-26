CREATE TABLE "learning_path_step_exercises" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"step_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "pk_learning_path_step_exercises" PRIMARY KEY("id"),
	CONSTRAINT "uq_learning_path_step_exercises_step_id_exercise_id" UNIQUE("step_id","exercise_id")
);
--> statement-breakpoint
CREATE TABLE "learning_path_step_exercises_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"step_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "pk_learning_path_step_exercises_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_learning_path_step_exercises_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "learning_path_step_links" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"step_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"title" varchar(200),
	"url" varchar(2048) NOT NULL,
	CONSTRAINT "pk_learning_path_step_links" PRIMARY KEY("id"),
	CONSTRAINT "ck_learning_path_step_links_url" CHECK (url ~* '^https?://')
);
--> statement-breakpoint
CREATE TABLE "learning_path_step_links_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"step_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"title" varchar(200),
	"url" varchar(2048) NOT NULL,
	CONSTRAINT "pk_learning_path_step_links_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_learning_path_step_links_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "learning_path_steps" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"path_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"kind" varchar(20) NOT NULL,
	"title" varchar(200),
	"content" text,
	"mock_exam_id" uuid,
	CONSTRAINT "pk_learning_path_steps" PRIMARY KEY("id"),
	CONSTRAINT "ck_learning_path_steps_kind" CHECK ("kind" IN ('theory', 'exercises', 'mock_exam')),
	CONSTRAINT "ck_learning_path_steps_title" CHECK ((kind = 'mock_exam') = (title IS NULL)),
	CONSTRAINT "ck_learning_path_steps_content" CHECK (kind = 'theory' OR content IS NULL),
	CONSTRAINT "ck_learning_path_steps_mock_exam" CHECK ((kind = 'mock_exam') = (mock_exam_id IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "learning_path_steps_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"path_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"kind" varchar(20) NOT NULL,
	"title" varchar(200),
	"content" text,
	"mock_exam_id" uuid,
	CONSTRAINT "pk_learning_path_steps_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_learning_path_steps_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "learning_paths" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"teacher_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"description" text,
	CONSTRAINT "pk_learning_paths" PRIMARY KEY("id")
);
--> statement-breakpoint
CREATE TABLE "learning_paths_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"teacher_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"description" text,
	CONSTRAINT "pk_learning_paths_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_learning_paths_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "mock_exam_items" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"mock_exam_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "pk_mock_exam_items" PRIMARY KEY("id"),
	CONSTRAINT "uq_mock_exam_items_mock_exam_id_exercise_id" UNIQUE("mock_exam_id","exercise_id")
);
--> statement-breakpoint
CREATE TABLE "mock_exam_items_history" (
	"history_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"operation" varchar(6) NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_to" timestamp with time zone,
	"changed_by" varchar(128),
	"mock_exam_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "pk_mock_exam_items_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_mock_exam_items_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
CREATE TABLE "mock_exams" (
	"id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"teacher_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"description" text,
	"minimum_score" smallint,
	CONSTRAINT "pk_mock_exams" PRIMARY KEY("id"),
	CONSTRAINT "ck_mock_exams_minimum_score" CHECK (minimum_score BETWEEN 1 AND 100)
);
--> statement-breakpoint
CREATE TABLE "mock_exams_history" (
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
	"minimum_score" smallint,
	CONSTRAINT "pk_mock_exams_history" PRIMARY KEY("history_id"),
	CONSTRAINT "ck_mock_exams_history_operation" CHECK ("operation" IN ('insert', 'update', 'delete'))
);
--> statement-breakpoint
ALTER TABLE "learning_path_step_exercises" ADD CONSTRAINT "fk_learning_path_step_exercises_step_id_learning_path_steps" FOREIGN KEY ("step_id") REFERENCES "public"."learning_path_steps"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_path_step_exercises" ADD CONSTRAINT "fk_learning_path_step_exercises_exercise_id_exercises" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_path_step_links" ADD CONSTRAINT "fk_learning_path_step_links_step_id_learning_path_steps" FOREIGN KEY ("step_id") REFERENCES "public"."learning_path_steps"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_path_steps" ADD CONSTRAINT "fk_learning_path_steps_path_id_learning_paths" FOREIGN KEY ("path_id") REFERENCES "public"."learning_paths"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_path_steps" ADD CONSTRAINT "fk_learning_path_steps_mock_exam_id_mock_exams" FOREIGN KEY ("mock_exam_id") REFERENCES "public"."mock_exams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_paths" ADD CONSTRAINT "fk_learning_paths_teacher_id_teachers" FOREIGN KEY ("teacher_id") REFERENCES "public"."teachers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_paths" ADD CONSTRAINT "fk_learning_paths_subject_id_subjects" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mock_exam_items" ADD CONSTRAINT "fk_mock_exam_items_mock_exam_id_mock_exams" FOREIGN KEY ("mock_exam_id") REFERENCES "public"."mock_exams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mock_exam_items" ADD CONSTRAINT "fk_mock_exam_items_exercise_id_exercises" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mock_exams" ADD CONSTRAINT "fk_mock_exams_teacher_id_teachers" FOREIGN KEY ("teacher_id") REFERENCES "public"."teachers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ix_learning_path_step_exercises_exercise_id" ON "learning_path_step_exercises" USING btree ("exercise_id");--> statement-breakpoint
CREATE INDEX "ix_learning_path_step_exercises_history_id_valid_from" ON "learning_path_step_exercises_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_learning_path_step_links_step_id" ON "learning_path_step_links" USING btree ("step_id");--> statement-breakpoint
CREATE INDEX "ix_learning_path_step_links_history_id_valid_from" ON "learning_path_step_links_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_learning_path_steps_path_id" ON "learning_path_steps" USING btree ("path_id");--> statement-breakpoint
CREATE INDEX "ix_learning_path_steps_mock_exam_id" ON "learning_path_steps" USING btree ("mock_exam_id");--> statement-breakpoint
CREATE INDEX "ix_learning_path_steps_history_id_valid_from" ON "learning_path_steps_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_learning_paths_teacher_id" ON "learning_paths" USING btree ("teacher_id");--> statement-breakpoint
CREATE INDEX "ix_learning_paths_subject_id" ON "learning_paths" USING btree ("subject_id");--> statement-breakpoint
CREATE INDEX "ix_learning_paths_history_id_valid_from" ON "learning_paths_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_mock_exam_items_exercise_id" ON "mock_exam_items" USING btree ("exercise_id");--> statement-breakpoint
CREATE INDEX "ix_mock_exam_items_history_id_valid_from" ON "mock_exam_items_history" USING btree ("id","valid_from");--> statement-breakpoint
CREATE INDEX "ix_mock_exams_teacher_id" ON "mock_exams" USING btree ("teacher_id");--> statement-breakpoint
CREATE INDEX "ix_mock_exams_history_id_valid_from" ON "mock_exams_history" USING btree ("id","valid_from");
import type { Weekday } from "./model";
import type { TeacherPublic } from "@/features/enrollments/types";

export type PlanSubject = { subject: { id: string; name: string }; weeklyHours: number; weekdays: Weekday[] };

export type StudyPlan = {
  id: string;
  title: string;
  description: string | null;
  requiredWeeklyHours: number;
  subjects: PlanSubject[];
  createdAt: string;
  updatedAt: string;
};

export type Assignment = {
  id: string;
  planId: string;
  studentId: string;
  endedAt: string | null;
  createdAt: string;
};

export type StudentStudyPlan = {
  assignmentId: string;
  assignedAt: string;
  teacher: TeacherPublic;
  planId: string;
  title: string;
  description: string | null;
  requiredWeeklyHours: number;
  availableExercises: number;
  subjects: PlanSubject[];
};

export type Progress = {
  assignmentId: string;
  weekStart: string;
  weekEnd: string;
  requiredWeeklyHours: number;
  weekCompletedHours: number;
  completedHours: number;
  availableExercises: number;
  attemptedExercises: number;
  totalAttempts: number;
  pendingReviews: number;
  approvedAttempts: number;
  subjects: {
    subject: { id: string; name: string };
    weekdays: Weekday[];
    weeklyHours: number;
    weekCompletedHours: number;
    weekRemainingHours: number;
    totalCompletedHours: number;
  }[];
};

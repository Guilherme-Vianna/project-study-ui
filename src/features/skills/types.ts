export type SkillSummary = { id: string; name: string; group: { id: string; name: string } };

export type SkillLevel = { id: string; name: string; description: string | null; position: number };

export type SkillGroup = {
  id: string;
  name: string;
  description: string | null;
  levels: SkillLevel[];
  skills: { id: string; name: string; description: string | null; position: number }[];
  createdAt: string;
  updatedAt: string;
};

export type StudentSkill = {
  id: string;
  studentId: string;
  skill: SkillSummary;
  level: SkillLevel;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type StudentSkillHistoryEntry = {
  operation: "insert" | "update" | "delete";
  levelId: string;
  levelName: string | null;
  levelPosition: number | null;
  notes: string | null;
  validFrom: string;
  changedBy: string | null;
};

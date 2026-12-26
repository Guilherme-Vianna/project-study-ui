export type Invite = {
  id: string;
  token: string;
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  isActive: boolean;
};

export type TeacherPublic = {
  id: string;
  firstName: string | null;
  lastName: string | null;
};

export type InvitePreview = {
  teacher: TeacherPublic;
  expiresAt: string | null;
};

import type { ProfileField } from "./fields";
import type { Role } from "./roles";

export type Account = {
  uid: string;
  email: string | null;
  name: string | null;
  role: Role | null;
  teacher: Profile | null;
  student: Profile | null;
};

export type Profile = {
  id: string;
  firebaseUid: string;
  firstName: string | null;
  lastName: string | null;
  birthDate: string | null;
  postalCode: string | null;
  mobilePhone: string | null;
  createdAt: string;
  updatedAt: string;
  missingFields: ProfileField[];
  profileComplete: boolean;
};

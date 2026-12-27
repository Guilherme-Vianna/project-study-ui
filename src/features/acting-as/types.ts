import type { Role } from "@/features/account/roles";

export type ActingPerson = { uid: string; name: string; role: Role; isMyStudent: boolean };

export type ActingOptions = { current: ActingPerson | null; people: ActingPerson[] };

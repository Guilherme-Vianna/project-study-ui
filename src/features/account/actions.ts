"use server";

import { redirect } from "next/navigation";
import { getMyAccount, registerProfile, updateMyProfile } from "@/features/account/server/service";
import { profileOf } from "@/features/account/roles";
import { HOME_PATH, ONBOARDING_PATH, PROFILE_PATH } from "@/lib/routes";
import { requireSession } from "@/server/auth/require-session";
import { invalidState, stateFromAppError, type ProfileFormState } from "./action-state";
import { invitePath } from "@/features/enrollments/links";
import { filledFields, readProfileForm, toPayload, validateProfile } from "./fields";
import type { Role } from "./roles";

async function register(role: Role, formData: FormData): Promise<ProfileFormState> {
  await requireSession();

  const values = readProfileForm(formData);
  const fieldErrors = validateProfile(values);
  if (Object.keys(fieldErrors).length) return invalidState(fieldErrors);

  try {
    await registerProfile(role, toPayload(values));
  } catch (error) {
    return stateFromAppError(error, role);
  }
  const invite = formData.get("convite");
  if (role === "student" && typeof invite === "string" && invite) {
    redirect(`${invitePath(invite)}?perfil=criado`);
  }
  redirect(`${HOME_PATH}?bem-vindo=${role}`);
}

export async function registerTeacherAction(_: ProfileFormState, formData: FormData) {
  return register("teacher", formData);
}

export async function registerStudentAction(_: ProfileFormState, formData: FormData) {
  return register("student", formData);
}

export async function updateProfileAction(_: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  await requireSession();

  let account;
  try {
    account = await getMyAccount();
  } catch (error) {
    return stateFromAppError(error, "teacher");
  }
  const role = account.role;
  const profile = profileOf(account);
  if (!role || !profile) redirect(ONBOARDING_PATH);

  const values = readProfileForm(formData);
  const fieldErrors = validateProfile(values, { locked: filledFields(profile) });
  if (Object.keys(fieldErrors).length) return invalidState(fieldErrors);

  try {
    await updateMyProfile(role, toPayload(values));
  } catch (error) {
    return stateFromAppError(error, role);
  }
  redirect(`${PROFILE_PATH}?salvo=1`);
}

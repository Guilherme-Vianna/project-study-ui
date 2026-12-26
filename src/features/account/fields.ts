export const PROFILE_FIELDS = ["firstName", "lastName", "birthDate", "postalCode", "mobilePhone"] as const;

export type ProfileField = (typeof PROFILE_FIELDS)[number];
export type ProfileValues = Record<ProfileField, string>;
export type ProfileFieldErrors = Partial<Record<ProfileField, string>>;
export type ProfilePayload = Partial<Record<ProfileField, string>>;

export const PROFILE_LABELS: Record<ProfileField, string> = {
  firstName: "Nome",
  lastName: "Sobrenome",
  birthDate: "Data de nascimento",
  postalCode: "CEP",
  mobilePhone: "Celular",
};

export const REQUIRED_FIELDS: readonly ProfileField[] = ["firstName", "lastName"];

export const MIN_BIRTH_DATE = "1900-01-01";
const FIRST_NAME_MAX = 100;
const LAST_NAME_MAX = 150;

const invalidMessages: Record<ProfileField, string> = {
  firstName: "Digite seu nome.",
  lastName: "Digite seu sobrenome.",
  birthDate: "Digite uma data válida.",
  postalCode: "O CEP precisa ter 8 dígitos, como 01310-100.",
  mobilePhone: "Digite um celular com DDD, como (11) 98765-4321.",
};

export const EMPTY_PROFILE: ProfileValues = {
  firstName: "",
  lastName: "",
  birthDate: "",
  postalCode: "",
  mobilePhone: "",
};

export function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

export function formatPostalCode(value: string) {
  const digits = digitsOnly(value).slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}

export function formatMobilePhone(value: string) {
  let digits = digitsOnly(value);
  if (digits.length > 11 && digits.startsWith("55")) digits = digits.slice(2);
  digits = digits.slice(0, 11);
  if (digits.length <= 2) return digits ? `(${digits}` : "";
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function todayIso(now = new Date()) {
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function validateBirthDate(value: string, today: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
    return invalidMessages.birthDate;
  }
  if (value > today) return "A data de nascimento não pode estar no futuro.";
  if (value < MIN_BIRTH_DATE) return "Confira o ano: a data precisa ser depois de 1900.";
  return undefined;
}

export function validateProfile(
  values: ProfileValues,
  { locked = [], today = todayIso() }: { locked?: readonly ProfileField[]; today?: string } = {},
): ProfileFieldErrors {
  const errors: ProfileFieldErrors = {};
  const firstName = values.firstName.trim();
  const lastName = values.lastName.trim();
  const postalCode = digitsOnly(values.postalCode);
  const phone = digitsOnly(values.mobilePhone);

  if (!firstName) errors.firstName = invalidMessages.firstName;
  else if (firstName.length > FIRST_NAME_MAX) errors.firstName = `Use até ${FIRST_NAME_MAX} caracteres.`;

  if (!lastName) errors.lastName = invalidMessages.lastName;
  else if (lastName.length > LAST_NAME_MAX) errors.lastName = `Use até ${LAST_NAME_MAX} caracteres.`;

  if (values.birthDate) {
    const error = validateBirthDate(values.birthDate, today);
    if (error) errors.birthDate = error;
  }
  if (postalCode && postalCode.length !== 8) errors.postalCode = invalidMessages.postalCode;
  if (phone && !/^[1-9][1-9]9\d{8}$/.test(phone)) errors.mobilePhone = invalidMessages.mobilePhone;

  for (const field of locked) {
    if (!errors[field] && !values[field].trim()) {
      errors[field] = "Este dado já foi salvo e não pode ficar em branco.";
    }
  }
  return errors;
}

export function toPayload(values: ProfileValues): ProfilePayload {
  const payload: ProfilePayload = {};
  const first = values.firstName.trim();
  const last = values.lastName.trim();
  if (first) payload.firstName = first;
  if (last) payload.lastName = last;
  if (values.birthDate) payload.birthDate = values.birthDate;
  if (digitsOnly(values.postalCode)) payload.postalCode = digitsOnly(values.postalCode);
  if (digitsOnly(values.mobilePhone)) payload.mobilePhone = digitsOnly(values.mobilePhone);
  return payload;
}

export function readProfileForm(formData: FormData): ProfileValues {
  const read = (field: ProfileField) => {
    const value = formData.get(field);
    return typeof value === "string" ? value : "";
  };
  return {
    firstName: read("firstName"),
    lastName: read("lastName"),
    birthDate: read("birthDate"),
    postalCode: read("postalCode"),
    mobilePhone: read("mobilePhone"),
  };
}

export function profileToValues(profile: Partial<Record<ProfileField, string | null>>): ProfileValues {
  return {
    firstName: profile.firstName ?? "",
    lastName: profile.lastName ?? "",
    birthDate: profile.birthDate ?? "",
    postalCode: formatPostalCode(profile.postalCode ?? ""),
    mobilePhone: formatMobilePhone(profile.mobilePhone ?? ""),
  };
}

export function filledFields(profile: Partial<Record<ProfileField, string | null>>): ProfileField[] {
  return PROFILE_FIELDS.filter((field) => Boolean(profile[field]));
}

export function fieldErrorsFromIssues(
  issues: { path: PropertyKey[] }[],
): ProfileFieldErrors {
  const errors: ProfileFieldErrors = {};
  for (const issue of issues) {
    const field = issue.path.find((part): part is ProfileField =>
      PROFILE_FIELDS.includes(part as ProfileField),
    );
    if (field) errors[field] = invalidMessages[field];
  }
  return errors;
}

export function splitDisplayName(name: string | null | undefined) {
  const [first = "", ...rest] = (name ?? "").trim().split(/\s+/);
  return { firstName: first, lastName: rest.join(" ") };
}

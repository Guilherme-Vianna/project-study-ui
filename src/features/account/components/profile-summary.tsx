import type { Profile } from "@/features/account/types";
import { formatMobilePhone, formatPostalCode, PROFILE_LABELS } from "@/features/account/fields";

export function ProfileSummary({ profile, email }: { profile: Profile; email: string | null }) {
  const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(" ");
  const birthDate = profile.birthDate
    ? new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(new Date(profile.birthDate))
    : null;
  const rows = [
    { label: "Nome", value: fullName || null },
    { label: "E-mail", value: email },
    { label: PROFILE_LABELS.mobilePhone, value: profile.mobilePhone ? formatMobilePhone(profile.mobilePhone) : null },
    { label: PROFILE_LABELS.birthDate, value: birthDate },
    { label: PROFILE_LABELS.postalCode, value: profile.postalCode ? formatPostalCode(profile.postalCode) : null },
  ];

  return (
    <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
      {rows.map((row) => (
        <div key={row.label}>
          <dt className="text-sm text-muted">{row.label}</dt>
          <dd className={`mt-1 font-medium ${row.value ? "text-ink" : "text-muted"}`}>{row.value ?? "Não informado"}</dd>
        </div>
      ))}
    </dl>
  );
}

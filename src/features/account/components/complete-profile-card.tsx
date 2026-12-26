import Paper from "@mui/material/Paper";
import { ButtonLink } from "@/components/ui/button-link";
import { ProgressBar } from "@/components/ui/progress-bar";
import type { Profile } from "@/features/account/types";
import { PROFILE_EDIT_PATH } from "@/lib/routes";
import { PROFILE_FIELDS, PROFILE_LABELS } from "@/features/account/fields";

export function CompleteProfileCard({ profile }: { profile: Profile }) {
  if (profile.profileComplete) return null;
  const missing = profile.missingFields.map((field) => (field === "postalCode" ? PROFILE_LABELS[field] : PROFILE_LABELS[field].toLowerCase()));
  const total = PROFILE_FIELDS.length;
  const done = total - missing.length;

  return (
    <Paper variant="outlined" className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center">
      <div className="flex-1">
        <p className="text-ink">
          <span className="font-semibold">Complete seu perfil</span>{" "}
          <span className="text-sm text-muted">
            {done} de {total} campos
          </span>
        </p>
        <p className="mb-2 text-sm text-muted">
          Falta{missing.length > 1 ? "m" : ""}: {new Intl.ListFormat("pt-BR").format(missing)}.
        </p>
        <div className="max-w-md">
          <ProgressBar label="Perfil preenchido" value={done} max={total} />
        </div>
      </div>
      <ButtonLink href={PROFILE_EDIT_PATH} variant="secondary" className="self-start sm:self-auto">
        Completar perfil
      </ButtonLink>
    </Paper>
  );
}

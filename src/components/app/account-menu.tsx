"use client";

import ButtonBase from "@mui/material/ButtonBase";
import Divider from "@mui/material/Divider";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { useColorScheme } from "@mui/material/styles";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { ExpandIcon, HelpIcon, MoonIcon, SignOutIcon, SunIcon, UserIcon } from "@/components/ui/icons";
import { RouterLink } from "@/components/ui/router-link";
import { Spinner } from "@/components/ui/spinner";
import { LOGIN_PATH, PROFILE_PATH } from "@/lib/routes";
import { destroyServerSession } from "@/features/auth/client-session";
import { getFirebaseAuth, isFirebaseConfigured } from "@/features/auth/firebase-client";
import { ACCOUNT_TOUR_TARGET, startTour } from "@/features/tour/steps";

type AccountMenuProps = {
  name: string;
  email: string | null;
  roleLabel: string | null;
  canReplayTour?: boolean;
};

export function AccountMenu({ name, email, roleLabel, canReplayTour = false }: AccountMenuProps) {
  const router = useRouter();
  const { mode, setMode } = useColorScheme();
  const dark = mode === "dark";
  const menuId = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const open = anchor !== null;
  const close = () => setAnchor(null);

  async function handleSignOut() {
    setSigningOut(true);
    if (isFirebaseConfigured()) await signOut(getFirebaseAuth());
    await destroyServerSession();
    router.replace(LOGIN_PATH);
  }

  return (
    <div data-tour={ACCOUNT_TOUR_TARGET}>
      <ButtonBase
        aria-haspopup="menu"
        aria-label={`Abrir menu da conta de ${name}`}
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={(event) => setAnchor(event.currentTarget)}
        className="min-h-12 w-full justify-start gap-2.5 rounded px-2 text-ink hover:bg-fill"
      >
        <Avatar name={name} className="size-9 text-sm" />
        <span className="hidden min-w-0 flex-1 text-left sm:block">
          <span className="block truncate text-sm leading-tight font-semibold">{name}</span>
          {roleLabel && <span className="block text-xs leading-tight text-muted">{roleLabel}</span>}
        </span>
        <ExpandIcon className="hidden size-4 text-muted sm:block" />
      </ButtonBase>

      <Menu
        id={menuId}
        anchorEl={anchor}
        open={open}
        onClose={close}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ list: { "aria-label": "Conta" }, paper: { className: "w-72" } }}
      >
        <MenuItem component={RouterLink} href={PROFILE_PATH} onClick={close}>
          <ListItemIcon>
            <UserIcon />
          </ListItemIcon>
          Meu perfil
        </MenuItem>
        {canReplayTour && (
          <MenuItem
            onClick={() => {
              close();
              startTour();
            }}
          >
            <ListItemIcon>
              <HelpIcon />
            </ListItemIcon>
            Ver tour do sistema
          </MenuItem>
        )}
        <MenuItem onClick={() => setMode(dark ? "light" : "dark")}>
          <ListItemIcon>{dark ? <SunIcon /> : <MoonIcon />}</ListItemIcon>
          {dark ? "Usar tema claro" : "Usar tema escuro"}
        </MenuItem>
        <Divider />
        <MenuItem disabled={signingOut} onClick={handleSignOut}>
          <ListItemIcon>{signingOut ? <Spinner /> : <SignOutIcon />}</ListItemIcon>
          {signingOut ? "Saindo…" : "Sair"}
        </MenuItem>
        {email && <li role="presentation" className="truncate px-3 pt-1 pb-2 text-sm text-muted">{email}</li>}
      </Menu>
    </div>
  );
}

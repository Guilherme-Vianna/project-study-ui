"use client";

import ListItemIcon from "@mui/material/ListItemIcon";
import ListSubheader from "@mui/material/ListSubheader";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { useId, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { BackIcon, UsersIcon } from "@/components/ui/icons";
import { ROLE_COPY } from "@/features/account/roles";
import { HOME_PATH } from "@/lib/routes";
import { actAsAction } from "../actions";
import type { ActingOptions } from "../types";

/** Development only: floats above the bottom bar and the editor footer. */
export function ActingAsBar({ current, people }: ActingOptions) {
  const menuId = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const groups = [
    { title: "Seus alunos", items: people.filter(({ isMyStudent }) => isMyStudent) },
    { title: "Outros alunos", items: people.filter(({ role, isMyStudent }) => role === "student" && !isMyStudent) },
    { title: "Professores", items: people.filter(({ role }) => role === "teacher") },
  ].filter(({ items }) => items.length > 0);

  async function actAs(uid: string | null) {
    setAnchor(null);
    setSwitching(true);
    setError(null);
    const result = await actAsAction(uid).catch(() => ({ ok: false as const, error: "Não foi possível trocar de pessoa. Tente de novo." }));
    if (result.ok) {
      // A full load drops everything the browser kept from the previous person.
      window.location.assign(HOME_PATH);
      return;
    }
    setError(result.error);
    setSwitching(false);
  }

  return (
    <aside
      aria-label="Ferramentas de desenvolvimento"
      className="fixed right-4 bottom-[calc(9rem+env(safe-area-inset-bottom))] z-30 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-2 lg:bottom-24"
    >
      {error && (
        <p role="alert" className="rounded-card border border-border bg-overlay px-4 py-2 text-sm text-danger shadow-floating">
          {error}
        </p>
      )}
      <div className="flex max-w-full items-center gap-1 rounded-full border border-border bg-overlay p-1 shadow-floating">
        <Button
          variant="link"
          className="min-w-0"
          icon={<UsersIcon className="size-4" />}
          loading={switching}
          loadingLabel="Trocando…"
          aria-haspopup="menu"
          aria-expanded={anchor !== null}
          aria-controls={anchor ? menuId : undefined}
          onClick={(event) => setAnchor(event.currentTarget)}
        >
          <span className="truncate">{current ? `${current.name} (${ROLE_COPY[current.role].label.toLowerCase()})` : "Agir como…"}</span>
        </Button>
        {current && (
          <Button variant="secondary" className="shrink-0" icon={<BackIcon className="size-4" />} disabled={switching} onClick={() => actAs(null)}>
            Voltar a ser eu
          </Button>
        )}
      </div>
      <Menu
        id={menuId}
        anchorEl={anchor}
        open={anchor !== null}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
        transformOrigin={{ vertical: "bottom", horizontal: "right" }}
        slotProps={{ list: { "aria-label": "Agir como" }, paper: { className: "w-72 max-h-96" } }}
      >
        {people.length === 0 && <MenuItem disabled>Nenhuma outra conta no banco</MenuItem>}
        {groups.flatMap(({ title, items }) => [
          <ListSubheader key={title} role="presentation" className="bg-overlay">
            {title}
          </ListSubheader>,
          ...items.map(({ uid, name }) => (
            <MenuItem key={uid} selected={uid === current?.uid} onClick={() => actAs(uid)}>
              <ListItemIcon>
                <Avatar name={name} className="size-7 text-xs" />
              </ListItemIcon>
              <span className="truncate">{name}</span>
            </MenuItem>
          )),
        ])}
      </Menu>
    </aside>
  );
}

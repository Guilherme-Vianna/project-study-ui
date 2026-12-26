"use client";

import MuiButton from "@mui/material/Button";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LOGIN_PATH } from "@/lib/routes";
import { destroyServerSession } from "@/features/auth/client-session";
import { getFirebaseAuth, isFirebaseConfigured } from "@/features/auth/firebase-client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    setPending(true);
    if (isFirebaseConfigured()) await signOut(getFirebaseAuth());
    await destroyServerSession();
    router.replace(LOGIN_PATH);
  }

  return (
    <MuiButton color="inherit" disabled={pending} aria-busy={pending || undefined} onClick={handleSignOut}>
      {pending ? "Saindo…" : "Sair"}
    </MuiButton>
  );
}

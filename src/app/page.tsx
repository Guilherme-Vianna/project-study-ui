import type { Metadata } from "next";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { LoginForm } from "@/features/auth/components/login-form";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = {
  title: "Entrar",
};

export default function LoginPage() {
  return (
    <main className="grid flex-1 place-items-center bg-[radial-gradient(ellipse_at_top,var(--color-primary-soft),transparent_65%)] px-4 py-10">
      <Paper variant="outlined" className="w-full max-w-md p-6 sm:p-8">
        <Logo />
        <Typography variant="h1" className="mt-7">
          Que bom ver você
        </Typography>
        <p className="mt-1.5 mb-6 text-muted">Entre para abrir seus planos, exercícios e correções.</p>
        <LoginForm />
      </Paper>
    </main>
  );
}

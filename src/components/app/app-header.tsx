import Link from "next/link";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { Logo } from "@/components/brand/logo";
import {
  CalendarIcon,
  ClipboardIcon,
  ExamIcon,
  ExerciseIcon,
  HomeIcon,
  PackageIcon,
  PathIcon,
  SkillIcon,
  SubjectIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { listAttempts } from "@/features/attempts/server/service";
import { profileOf, ROLE_COPY, type Role } from "@/features/account/roles";
import {
  EXERCISES_PATH,
  HOME_PATH,
  LEARNING_PATHS_PATH,
  MOCK_EXAMS_PATH,
  MY_PLAN_PATH,
  MY_PACKAGES_PATH,
  MY_SKILLS_PATH,
  PACKAGES_PATH,
  PLANS_PATH,
  PRACTICE_PATH,
  REVIEWS_PATH,
  SKILLS_PATH,
  STUDENTS_PATH,
  SUBJECTS_PATH,
} from "@/lib/routes";
import { loadCurrentAccount } from "@/features/account/server/current-account";
import { AccountMenu } from "./account-menu";
import { MainNav, type NavItem } from "./main-nav";
import { ProductTour } from "@/features/tour/components/product-tour";

type NavGroup = { title?: string; items: NavItem[] };

const navigation: Record<Role, NavGroup[]> = {
  teacher: [
    {
      items: [
        { href: HOME_PATH, label: "Início", icon: <HomeIcon />, primary: true },
        { href: STUDENTS_PATH, label: "Alunos", icon: <UsersIcon />, primary: true },
        { href: REVIEWS_PATH, label: "Correções", icon: <ClipboardIcon />, primary: true },
        { href: PLANS_PATH, label: "Planos", icon: <CalendarIcon /> },
      ],
    },
    {
      title: "Conteúdo",
      items: [
        { href: LEARNING_PATHS_PATH, label: "Trilhas", icon: <PathIcon /> },
        { href: MOCK_EXAMS_PATH, label: "Simulados", icon: <ExamIcon /> },
        { href: EXERCISES_PATH, label: "Exercícios", icon: <ExerciseIcon />, primary: true },
        { href: PACKAGES_PATH, label: "Pacotes", icon: <PackageIcon /> },
        { href: SUBJECTS_PATH, label: "Assuntos", icon: <SubjectIcon /> },
        { href: SKILLS_PATH, label: "Habilidades", icon: <SkillIcon /> },
      ],
    },
  ],
  student: [
    {
      items: [
        { href: HOME_PATH, label: "Início", icon: <HomeIcon />, primary: true },
        { href: MY_PLAN_PATH, label: "Meu plano", icon: <CalendarIcon />, primary: true },
        { href: PRACTICE_PATH, label: "Exercícios", icon: <ExerciseIcon />, primary: true },
        { href: MY_PACKAGES_PATH, label: "Pacotes", icon: <PackageIcon />, primary: true },
        { href: MY_SKILLS_PATH, label: "Habilidades", icon: <SkillIcon />, primary: true },
      ],
    },
  ],
};

export function HeaderLogo() {
  return (
    <Link
      href={HOME_PATH}
      aria-label="Project Study, ir para o início"
      className="inline-flex items-center rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <Logo />
    </Link>
  );
}

async function countPendingReviews() {
  try {
    return (await listAttempts({ reviewStatus: "pending" }, { limit: 1 })).total;
  } catch {
    return 0;
  }
}

export async function HeaderNav() {
  const { account } = await loadCurrentAccount();
  if (!account?.role) return null;
  const pending = account.role === "teacher" ? await countPendingReviews() : 0;
  const groups = navigation[account.role].map(({ title, items }) => ({
    title,
    items: items.map((item) => (item.href === REVIEWS_PATH ? { ...item, count: pending } : item)),
  }));
  return <MainNav groups={groups} logo={<HeaderLogo />} account={<HeaderAccount />} />;
}

export async function HeaderTour() {
  const { account } = await loadCurrentAccount();
  return account?.role ? <ProductTour accountId={account.uid} role={account.role} /> : null;
}

export async function HeaderAccount() {
  const { user, account } = await loadCurrentAccount();
  if (!account) return <SignOutButton />;

  const profile = profileOf(account);
  const fullName = [profile?.firstName, profile?.lastName].filter(Boolean).join(" ");
  const name = fullName || account.name || user.name || account.email || "Sua conta";

  return (
    <AccountMenu
      name={name}
      email={account.email ?? user.email}
      roleLabel={account.role ? ROLE_COPY[account.role].label : null}
      canReplayTour={Boolean(account.role)}
    />
  );
}

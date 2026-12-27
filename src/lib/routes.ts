export const SESSION_COOKIE = "session";
/** Development only: Firebase uid of the person the developer acts as. */
export const ACTING_AS_COOKIE = "acting-as";
export const LOGIN_PATH = "/";
export const REJECTED_SESSION_PARAM = "sessao-encerrada";
/** Where the server sends a rejected session: the Proxy drops the cookie there instead of sending the user back. */
export const REJECTED_SESSION_PATH = `${LOGIN_PATH}?${REJECTED_SESSION_PARAM}=1`;
export const HOME_PATH = "/inicio";
export const ONBOARDING_PATH = "/cadastro";
export const TEACHER_SIGNUP_PATH = "/cadastro/professor";
export const STUDENT_SIGNUP_PATH = "/cadastro/aluno";
export const PROFILE_PATH = "/perfil";
export const PROFILE_EDIT_PATH = "/perfil/editar";
export const STUDENTS_PATH = "/alunos";
export const SUBJECTS_PATH = "/assuntos";
export const EXERCISES_PATH = "/exercicios";
export const PLANS_PATH = "/planos";
export const PACKAGES_PATH = "/pacotes";
export const LEARNING_PATHS_PATH = "/trilhas";
export const MOCK_EXAMS_PATH = "/simulados";
export const MY_PACKAGES_PATH = "/meus-pacotes";
export const REVIEWS_PATH = "/correcoes";
export const SKILLS_PATH = "/habilidades";
export const MY_PLAN_PATH = "/meu-plano";
export const PRACTICE_PATH = "/praticar";
export const MY_SKILLS_PATH = "/minhas-habilidades";
export const INVITE_PATH = "/convite";
export const NEXT_PARAM = "next";
export const PROTECTED_PATHS = [
  HOME_PATH,
  ONBOARDING_PATH,
  PROFILE_PATH,
  STUDENTS_PATH,
  SUBJECTS_PATH,
  EXERCISES_PATH,
  PLANS_PATH,
  PACKAGES_PATH,
  LEARNING_PATHS_PATH,
  MOCK_EXAMS_PATH,
  MY_PACKAGES_PATH,
  REVIEWS_PATH,
  SKILLS_PATH,
  MY_PLAN_PATH,
  PRACTICE_PATH,
  MY_SKILLS_PATH,
  INVITE_PATH,
];

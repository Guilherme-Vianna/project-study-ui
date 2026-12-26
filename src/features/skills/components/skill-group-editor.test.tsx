import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ saveSkillGroupAction: vi.fn(), router: { push: vi.fn() } }));
vi.mock("@/features/skills/actions", () => ({ saveSkillGroupAction: mocks.saveSkillGroupAction }));
vi.mock("next/navigation", () => ({ useRouter: () => mocks.router }));


describe("SkillGroupEditor", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it("keeps server-built items independent from items added in the browser", async () => {
    const serverItem = (index: number, name: string) => ({ key: `skill-item-${index}`, id: null, name, description: "" });
    const initialDraft = { name: "Inglês", description: "", levels: [serverItem(1, "Iniciante"), serverItem(2, "Avançado")], skills: [] };
    vi.resetModules();
    const { SkillGroupEditor: FreshEditor } = await import("./skill-group-editor");
    render(<FreshEditor groupId={null} initialDraft={initialDraft} existingNames={[]} />);

    await userEvent.click(screen.getByRole("button", { name: "Adicionar nível" }));
    await userEvent.type(screen.getByLabelText("Nome do nível 3"), "Fluente");
    await userEvent.click(screen.getByRole("button", { name: "Mover Fluente para cima" }));
    await userEvent.click(screen.getByRole("button", { name: "Mover Fluente para cima" }));

    expect(screen.getByLabelText("Nome do nível 1")).toHaveValue("Fluente");
    expect(screen.getByLabelText("Nome do nível 2")).toHaveValue("Iniciante");
    expect(screen.getByLabelText("Nome do nível 3")).toHaveValue("Avançado");

    await userEvent.click(screen.getByRole("button", { name: "Remover Fluente" }));
    expect(screen.getAllByRole("textbox", { name: /Nome do nível/ }).map((input) => (input as HTMLInputElement).value)).toEqual(["Iniciante", "Avançado"]);
  });
});

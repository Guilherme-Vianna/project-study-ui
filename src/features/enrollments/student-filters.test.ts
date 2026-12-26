import { describe, expect, it } from "vitest";
import { filterStudents, type StudentItem } from "./student-filters";

const student = (id: string, name: string, phone: string | null, complete = true): StudentItem => ({
  id,
  name,
  phone,
  phoneHref: null,
  complete,
});

const students = [
  student("1", "Bruno Lima", "(27) 99875-1326"),
  student("2", "Ágata Souza", null, false),
  student("3", "Caio Prado", "(11) 98765-4321"),
];

const names = (items: StudentItem[]) => items.map((item) => item.name);

describe("filterStudents", () => {

  it("searches ignoring accents and case", () => {
    expect(names(filterStudents(students, { query: "agata", filter: "all", sort: "name-asc" }))).toEqual(["Ágata Souza"]);
  });
});

import { describe, expect, it } from "vitest";
import { EMPTY_PROFILE, formatMobilePhone, formatPostalCode, toPayload, validateProfile } from "./fields";

const today = "2026-10-21";
const valid = { ...EMPTY_PROFILE, firstName: "Ana", lastName: "Souza" };

describe("profile fields", () => {
  it("masks while typing, follows the API rules and sends only filled fields as digits", () => {
    expect(formatPostalCode("0131")).toBe("0131");
    expect(formatPostalCode("01310100999")).toBe("01310-100");
    expect(formatMobilePhone("1")).toBe("(1");
    expect(formatMobilePhone("11987")).toBe("(11) 987");
    expect(formatMobilePhone("11987654321")).toBe("(11) 98765-4321");

    const errors = validateProfile(
      { ...valid, birthDate: "2030-01-01", postalCode: "0131", mobilePhone: "(11) 3333-4444" },
      { today },
    );
    expect(Object.keys(errors).sort()).toEqual(["birthDate", "mobilePhone", "postalCode"]);
    expect(validateProfile({ ...valid, birthDate: "1899-12-31" }, { today }).birthDate).toMatch(/1900/);

    expect(validateProfile(valid, { today, locked: ["postalCode"] }).postalCode).toMatch(/não pode ficar em branco/);

    expect(
      toPayload({ ...valid, firstName: " Ana ", postalCode: "01310-100", mobilePhone: "(11) 98765-4321" }),
    ).toEqual({ firstName: "Ana", lastName: "Souza", postalCode: "01310100", mobilePhone: "11987654321" });
  });
});

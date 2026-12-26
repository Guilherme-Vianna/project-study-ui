import { describe, expect, it } from "vitest";
import {
  EMPTY_PROFILE,
  
  formatMobilePhone,
  formatPostalCode,
  
  
  toPayload,
  validateProfile,
} from "./fields";

const today = "2026-10-21";
const valid = { ...EMPTY_PROFILE, firstName: "Ana", lastName: "Souza" };

describe("masks", () => {
  it("formats CEP and mobile phone while typing", () => {
    expect(formatPostalCode("0131")).toBe("0131");
    expect(formatPostalCode("01310100999")).toBe("01310-100");
    expect(formatMobilePhone("1")).toBe("(1");
    expect(formatMobilePhone("11987")).toBe("(11) 987");
    expect(formatMobilePhone("11987654321")).toBe("(11) 98765-4321");
  });
});

describe("validateProfile", () => {

  it("follows the API rules for optional fields", () => {
    const errors = validateProfile(
      { ...valid, birthDate: "2030-01-01", postalCode: "0131", mobilePhone: "(11) 3333-4444" },
      { today },
    );
    expect(Object.keys(errors).sort()).toEqual(["birthDate", "mobilePhone", "postalCode"]);
    expect(validateProfile({ ...valid, birthDate: "1899-12-31" }, { today }).birthDate).toMatch(/1900/);
  });

  it("does not let a saved field be cleared", () => {
    expect(validateProfile(valid, { today, locked: ["postalCode"] }).postalCode).toMatch(/não pode ficar em branco/);
  });
});

describe("toPayload", () => {
  it("sends only filled fields with digits for CEP and phone", () => {
    expect(
      toPayload({ ...valid, firstName: " Ana ", postalCode: "01310-100", mobilePhone: "(11) 98765-4321" }),
    ).toEqual({ firstName: "Ana", lastName: "Souza", postalCode: "01310100", mobilePhone: "11987654321" });
  });
});

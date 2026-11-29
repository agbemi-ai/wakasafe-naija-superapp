import { describe, expect, it } from "vitest";
import {
  classifyNafdacRecord,
  parseNafdacInput,
  type NafdacRegistrationRecord,
} from "./nafdac";

describe("NAFDAC product verification", () => {
  it("parses the combined product name and registration number example", () => {
    expect(parseNafdacInput("Paracetamol - NAFDAC No: A4-1234")).toEqual({
      productName: "Paracetamol",
      registrationNumber: "A4-1234",
    });
  });

  it("verifies only an exact product name and NAFDAC number match", () => {
    const input = parseNafdacInput("Paracetamol - NAFDAC No: A4-1234");
    expect(input).not.toBeNull();
    if (!input) return;

    const record: NafdacRegistrationRecord = {
      productName: "Paracetamol",
      registrationNumber: "A4-1234",
      manufacturer: "Example Manufacturer",
      category: "Drugs",
      officialStatus: "Active",
    };
    expect(classifyNafdacRecord(input, record).status).toBe("verified");
    expect(
      classifyNafdacRecord(input, { ...record, registrationNumber: "A4-9999" }).status,
    ).toBe("not_found");
  });

  it("returns a banned result only when the official record says it is banned", () => {
    const input = parseNafdacInput("Paracetamol - NAFDAC No: A4-1234");
    expect(input).not.toBeNull();
    if (!input) return;

    const record: NafdacRegistrationRecord = {
      productName: "Paracetamol",
      registrationNumber: "A4-1234",
      manufacturer: "Example Manufacturer",
      category: "Drugs",
      officialStatus: "Suspended",
      reason: "Registration suspended by NAFDAC.",
    };
    expect(classifyNafdacRecord(input, record)).toMatchObject({
      status: "banned",
      reason: "Registration suspended by NAFDAC.",
    });
  });
});
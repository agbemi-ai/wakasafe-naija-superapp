export type ParsedNafdacInput = {
  productName: string;
  registrationNumber: string;
};

export type NafdacRegistrationRecord = {
  productName: string;
  registrationNumber: string;
  manufacturer: string;
  category: string;
  officialStatus: string;
  reason?: string;
  sourceUrl?: string;
};

type NafdacResultBase = {
  productName: string;
  registrationNumber: string;
  sourceUrl?: string;
};

export type NafdacResult =
  | (NafdacResultBase & {
      status: "verified";
      manufacturer: string;
      category: string;
    })
  | (NafdacResultBase & {
      status: "banned";
      reason: string;
    })
  | (NafdacResultBase & {
      status: "not_found";
    });

const TAGGED_NUMBER = /(?:NAFDAC(?:\s*(?:REG(?:ISTRATION)?\.?\s*)?)?\s*(?:NO\.?|NUMBER)?\s*:?\s*|NRN\s*:?\s*)([A-Z]{0,3}\s*\d{1,3}\s*[-–]\s*\d{3,}[A-Z0-9-]*)/i;
const TRAILING_NUMBER = /(?:^|\s)([A-Z]{0,3}\s*\d{1,3}\s*[-–]\s*\d{3,}[A-Z0-9-]*)\s*$/i;

export function parseNafdacInput(value: string): ParsedNafdacInput | null {
  const input = value.replace(/\s+/g, " ").trim();
  if (!input) return null;

  const match = input.match(TAGGED_NUMBER) ?? input.match(TRAILING_NUMBER);
  if (!match || match.index === undefined) return null;

  const productName = input
    .slice(0, match.index)
    .replace(/[\s\-–—:#]+$/g, "")
    .trim();
  const registrationNumber = match[1]?.replace(/[\s–]/g, "-").toUpperCase();

  if (!productName || !registrationNumber) return null;

  return { productName, registrationNumber };
}

export function normalizeProductName(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function normalizeNafdacNumber(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function notFoundResult(input: ParsedNafdacInput): NafdacResult {
  return {
    status: "not_found",
    productName: input.productName,
    registrationNumber: input.registrationNumber,
  };
}

export function classifyNafdacRecord(
  input: ParsedNafdacInput,
  record: NafdacRegistrationRecord,
): NafdacResult {
  const exactMatch =
    normalizeProductName(input.productName) === normalizeProductName(record.productName) &&
    normalizeNafdacNumber(input.registrationNumber) ===
      normalizeNafdacNumber(record.registrationNumber);

  if (!exactMatch) return notFoundResult(input);

  const status = record.officialStatus.trim().toLowerCase();
  if (/banned|recalled|withdrawn|suspended|revoked|cancelled|canceled/.test(status)) {
    const result: NafdacResult = {
      status: "banned",
      productName: record.productName,
      registrationNumber: record.registrationNumber,
      reason:
        record.reason?.trim() || `NAFDAC lists this registration as ${record.officialStatus}.`,
    };
    if (record.sourceUrl) result.sourceUrl = record.sourceUrl;
    return result;
  }

  if (status === "active" || status === "ongoing renewal") {
    const result: NafdacResult = {
      status: "verified",
      productName: record.productName,
      registrationNumber: record.registrationNumber,
      manufacturer: record.manufacturer || "Not listed by NAFDAC",
      category: record.category || "Not listed by NAFDAC",
    };
    if (record.sourceUrl) result.sourceUrl = record.sourceUrl;
    return result;
  }

  return notFoundResult(input);
}
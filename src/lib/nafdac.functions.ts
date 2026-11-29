import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  classifyNafdacRecord,
  normalizeNafdacNumber,
  notFoundResult,
  type NafdacRegistrationRecord,
  type NafdacResult,
  type ParsedNafdacInput,
} from "./nafdac";

const GREENBOOK = "https://greenbook.nafdac.gov.ng";

type LookupResponse =
  | { ok: true; result: NafdacResult }
  | { ok: false; message: string };

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function readNestedString(
  record: Record<string, unknown>,
  parentKey: string,
  key: string,
): string {
  const parent = asRecord(record[parentKey]);
  return parent ? readString(parent, key) : "";
}

function manufacturerFromDetails(html: string): string {
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ");
  const match = text.match(/Manufacturer Name\s+(.+?)\s+Manufacturer Country/i);
  return match?.[1]?.trim() ?? "Not listed by NAFDAC";
}

async function fetchManufacturer(productId: string): Promise<string> {
  if (!/^\d+$/.test(productId)) return "Not listed by NAFDAC";

  try {
    const response = await fetch(`${GREENBOOK}/products/details/${productId}`, {
      headers: { Accept: "text/html" },
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return "Not listed by NAFDAC";
    return manufacturerFromDetails(await response.text());
  } catch {
    return "Not listed by NAFDAC";
  }
}

export const lookupNafdacProduct = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        productName: z.string().trim().min(2).max(120),
        registrationNumber: z
          .string()
          .trim()
          .min(4)
          .max(32)
          .regex(/^[A-Z0-9 -]+$/i),
      })
      .parse(input),
  )
  .handler(async ({ data }): Promise<LookupResponse> => {
    const input: ParsedNafdacInput = {
      productName: data.productName,
      registrationNumber: data.registrationNumber,
    };
    const params = new URLSearchParams({
      draw: "1",
      start: "0",
      length: "10",
      "search[value]": data.registrationNumber,
      "search[regex]": "false",
    });

    try {
      const response = await fetch(`${GREENBOOK}/?${params.toString()}`, {
        headers: {
          Accept: "application/json",
          "X-Requested-With": "XMLHttpRequest",
          Referer: `${GREENBOOK}/`,
        },
        redirect: "follow",
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        return { ok: false, message: "NAFDAC Greenbook is unavailable right now. Try again shortly." };
      }

      const payload = asRecord(await response.json());
      const rows = payload && Array.isArray(payload.data) ? payload.data : [];
      const row = rows
        .map(asRecord)
        .find(
          (candidate): candidate is Record<string, unknown> =>
            candidate !== null &&
            normalizeNafdacNumber(readString(candidate, "NAFDAC")) ===
              normalizeNafdacNumber(data.registrationNumber),
        );

      if (!row) return { ok: true, result: notFoundResult(input) };

      const productName = readString(row, "product_name");
      const registrationNumber = readString(row, "NAFDAC");
      const status = readString(row, "status");
      const productId = readString(row, "product_id");
      const category = readNestedString(row, "product_category", "name") || readString(row, "category_name");
      const reason =
        readString(row, "ban_reason") ||
        readString(row, "status_reason") ||
        readString(row, "reason");
      const sourceUrl = /^\d+$/.test(productId)
        ? `${GREENBOOK}/products/details/${productId}`
        : `${GREENBOOK}/`;
      const registration: NafdacRegistrationRecord = {
        productName,
        registrationNumber,
        manufacturer: "Not listed by NAFDAC",
        category,
        officialStatus: status,
        reason,
        sourceUrl,
      };
      const result = classifyNafdacRecord(input, registration);

      if (result.status !== "verified") return { ok: true, result };

      const manufacturer = await fetchManufacturer(productId);
      return { ok: true, result: { ...result, manufacturer } };
    } catch (error) {
      console.error("NAFDAC Greenbook lookup failed", error);
      return { ok: false, message: "NAFDAC Greenbook is unavailable right now. Try again shortly." };
    }
  });
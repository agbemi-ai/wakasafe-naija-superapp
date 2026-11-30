import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState, type FormEvent } from "react";
import { AlertTriangle, Camera, Loader2, Search, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Panel, Screen } from "@/components/ui-kit";
import { lookupNafdacProduct } from "@/lib/nafdac.functions";
import { parseNafdacInput, type NafdacResult } from "@/lib/nafdac";

export const Route = createFileRoute("/nafdac-verify")({
  head: () => ({
    meta: [
      { title: "NAFDAC Verify — Check Nigerian Product Registration | WakaSafe AI" },
      {
        name: "description",
        content:
          "Check a product name and NAFDAC number for Nigerian medicines, food, water, cosmetics, chemicals and devices.",
      },
      { property: "og:title", content: "NAFDAC Verify | WakaSafe AI" },
      {
        property: "og:description",
        content: "Check product registration details against the official NAFDAC Greenbook.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NafdacVerifyPage,
});

function NafdacVerifyPage() {
  const lookup = useServerFn(lookupNafdacProduct);
  const cameraInput = useRef<HTMLInputElement>(null);
  const [typedValue, setTypedValue] = useState("");
  const [result, setResult] = useState<NafdacResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [scanning, setScanning] = useState(false);

  const verifyValue = async (value: string) => {
    const parsed = parseNafdacInput(value);
    if (!parsed) {
      setResult(null);
      setError("Enter or snap both the product name and its NAFDAC number.");
      return;
    }

    setResult(null);
    setError(null);
    setChecking(true);
    try {
      const response = await lookup({ data: parsed });
      if (response.ok) setResult(response.result);
      else setError(response.message);
    } catch {
      setError("NAFDAC Greenbook is unavailable right now. Try again shortly.");
    } finally {
      setChecking(false);
    }
  };

  const submitTyped = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void verifyValue(typedValue);
  };

  const scanProduct = async (file: File | null) => {
    if (!file) return;
    setError(null);
    setResult(null);
    setScanning(true);
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng");
      try {
        const scan = await worker.recognize(file);
        await verifyValue(scan.data.text);
      } finally {
        await worker.terminate();
      }
    } catch (scanError) {
      console.error("NAFDAC label scan failed", scanError);
      setError("We could not read both details. Try a clearer photo or use TYPE.");
    } finally {
      setScanning(false);
    }
  };

  const reportHref = result
    ? `mailto:sf.alert@nafdac.gov.ng?subject=${encodeURIComponent("Report suspected fake or banned product")}&body=${encodeURIComponent(`${result.productName} · NAFDAC No: ${result.registrationNumber}`)}`
    : "mailto:sf.alert@nafdac.gov.ng?subject=Report%20suspected%20fake%20or%20banned%20product";

  return (
    <Screen title="NAFDAC Verify" subtitle="Check a product before you buy or use it">
      <Panel title="TYPE">
        <form onSubmit={submitTyped} className="space-y-3">
          <Field label="Product name and NAFDAC number">
            <Input
              value={typedValue}
              onChange={(event) => {
                setTypedValue(event.target.value);
                setResult(null);
                setError(null);
              }}
              placeholder="e.g. Paracetamol - NAFDAC No: A4-1234"
              autoComplete="off"
            />
          </Field>
          <Button type="submit" disabled={checking || scanning} className="w-full">
            {checking ? <Loader2 className="animate-spin" /> : <Search />}
            {checking ? "Checking NAFDAC…" : "Verify product"}
          </Button>
        </form>
      </Panel>

      <Panel title="SNAP">
        <input
          ref={cameraInput}
          type="file"
          accept="image/*"
          capture="environment"
          aria-label="Snap a product showing its NAFDAC number"
          className="sr-only"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0] ?? null;
            event.currentTarget.value = "";
            void scanProduct(file);
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={checking || scanning}
          onClick={() => cameraInput.current?.click()}
          className="h-auto min-h-11 w-full whitespace-normal py-3"
        >
          {scanning ? <Loader2 className="animate-spin" /> : <Camera />}
          {scanning ? "Reading product label…" : "Open Camera to Snap Product"}
        </Button>
      </Panel>

      {error ? (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {result ? <ResultPanel result={result} /> : null}

      <Panel title="What NAFDAC does">
        <p className="text-xs leading-relaxed text-muted-foreground">
          NAFDAC registers drugs, food, water, skincare, cosmetics, insecticides, pesticides,
          chemicals, herbal products and medical devices in Nigeria. Always check the NAFDAC
          number before you buy or use.
        </p>
        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
          This check searches the public Greenbook, which covers selected product categories and
          may not include every registered product. A missing result is not proof of counterfeiting;
          confirm items not listed here with the official NAFDAC portal.
        </p>
        <a
          href="https://registration.nafdac.gov.ng/"
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex text-xs font-semibold text-primary underline underline-offset-2"
        >
          Open official NAFDAC portal
        </a>
        <Button asChild variant="outline" className="mt-4 h-auto min-h-11 w-full whitespace-normal py-3">
          <a href={reportHref}>
            <AlertTriangle /> Report Fake / Banned Product to NAFDAC
          </a>
        </Button>
      </Panel>
    </Screen>
  );
}

function ResultPanel({ result }: { result: NafdacResult }) {
  const tone = {
    verified: "border-success/30 bg-success/10 text-success",
    banned: "border-destructive/30 bg-destructive/10 text-destructive",
    not_found: "border-warning/40 bg-warning/15 text-warning-foreground",
  }[result.status];

  return (
    <Panel>
      <div role="status" className={`rounded-lg border p-3 ${tone}`}>
        <p className="text-sm font-bold">
          {result.status === "verified" ? "VERIFIED" : result.status === "banned" ? "BANNED" : "NOT FOUND"}
        </p>
        <p className="mt-1 text-xs leading-relaxed">
          {result.status === "verified"
            ? "This product is registered with NAFDAC."
            : result.status === "banned"
              ? "This product has been BANNED by NAFDAC — DO NOT USE."
              : "Not found in NAFDAC database — This may be fake. Do not use it until checked with NAFDAC."}
        </p>
      </div>

      <dl className="mt-4 space-y-3 text-sm">
        <ResultRow label="Product Name" value={result.productName} />
        <ResultRow label="NAFDAC Number" value={result.registrationNumber} />
        {result.status === "verified" ? (
          <>
            <ResultRow label="Manufacturer" value={result.manufacturer} />
            <ResultRow label="Category" value={result.category} />
          </>
        ) : null}
        {result.status === "banned" ? <ResultRow label="Why it was banned" value={result.reason} /> : null}
      </dl>

      {result.sourceUrl ? (
        <a
          href={result.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex text-xs font-semibold text-primary underline underline-offset-2"
        >
          View official Greenbook record
        </a>
      ) : null}
    </Panel>
  );
}

function ResultRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words font-medium">{value}</dd>
    </div>
  );
}
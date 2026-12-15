import { NextRequest, NextResponse } from "next/server";
import { POSTAL_CODE_PATTERN, type PinCodeInfo } from "@/lib/customerValidation";

/**
 * Public: city and state for an Indian PIN code, used to fill the checkout form.
 *
 * Source: India Post data through https://api.postalpincode.in (free, no API key).
 * PINCODE_API_URL can point at another service with the same response format.
 * Answers are cached for a day; PIN data hardly ever changes.
 */
const DEFAULT_API_URL = "https://api.postalpincode.in/pincode";
const TIMEOUT_MS = 6000;

interface PostOffice {
  Name?: string;
  District?: string;
  State?: string;
}

interface PinApiResult {
  Status?: string;
  PostOffice?: PostOffice[] | null;
}

/** The value that appears most often (a PIN can span post offices in more than one district). */
function mostCommon(values: (string | undefined)[]) {
  const counts = new Map<string, number>();
  for (const value of values) {
    const clean = value?.trim();
    if (clean) counts.set(clean, (counts.get(clean) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

export async function GET(_request: NextRequest, context: { params: Promise<{ pin: string }> }) {
  const { pin } = await context.params;
  if (!POSTAL_CODE_PATTERN.test(pin)) {
    return NextResponse.json({ error: "Enter a 6-digit PIN code." }, { status: 400 });
  }

  const baseUrl = (process.env.PINCODE_API_URL?.trim() || DEFAULT_API_URL).replace(/\/+$/, "");
  let results: PinApiResult[];
  try {
    const response = await fetch(`${baseUrl}/${pin}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`PIN code service answered ${response.status}`);
    results = (await response.json()) as PinApiResult[];
  } catch (error) {
    console.warn(`PIN code lookup for ${pin} failed:`, error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: "Could not look up this PIN code right now. Please enter your city and state." },
      { status: 502 },
    );
  }

  const offices = Array.isArray(results) && results[0]?.Status === "Success" ? (results[0].PostOffice ?? []) : [];
  const city = mostCommon(offices.map((office) => office.District));
  const state = mostCommon(offices.map((office) => office.State));
  if (!city || !state) {
    return NextResponse.json(
      { error: "We could not find this PIN code. Please check it, or enter your city and state." },
      { status: 404, headers: { "Cache-Control": "public, max-age=3600" } },
    );
  }

  const localities = [...new Set(offices.map((office) => office.Name?.trim()).filter((name): name is string => Boolean(name)))]
    .sort((a, b) => a.localeCompare(b))
    .slice(0, 50);
  const info: PinCodeInfo = { pin, city, state, localities };
  return NextResponse.json(info, { headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400" } });
}

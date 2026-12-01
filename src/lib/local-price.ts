import { useEffect, useState } from "react";

// Shows a price the way a visitor understands it: naira in Nigeria; dollars elsewhere, with a rough
// figure in their own currency. Payment itself is always in naira or dollars.

const REGION_CURRENCY: Record<string, string> = {
  GB: "GBP", US: "USD", CA: "CAD", AU: "AUD", NZ: "NZD", GH: "GHS", KE: "KES", ZA: "ZAR", UG: "UGX", TZ: "TZS", RW: "RWF",
  CM: "XAF", SN: "XOF", CI: "XOF", BJ: "XOF", TG: "XOF", EG: "EGP", MA: "MAD", ZM: "ZMW", ZW: "USD", ET: "ETB", LR: "LRD", SL: "SLE", GM: "GMD",
  AE: "AED", SA: "SAR", QA: "QAR", KW: "KWD", IN: "INR", PK: "PKR", PH: "PHP", SG: "SGD", MY: "MYR", JP: "JPY", CN: "CNY", BR: "BRL", MX: "MXN",
  IE: "EUR", DE: "EUR", FR: "EUR", NL: "EUR", BE: "EUR", IT: "EUR", ES: "EUR", PT: "EUR", AT: "EUR", FI: "EUR", GR: "EUR", CH: "CHF", SE: "SEK", NO: "NOK", DK: "DKK", PL: "PLN",
};

export function inNigeria(): boolean {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz === "Africa/Lagos") return true;
    return navigator.languages?.some((l) => l.toUpperCase().endsWith("-NG")) ?? false;
  } catch {
    return true;
  }
}

function localCurrency(): string | null {
  for (const l of navigator.languages ?? []) {
    const region = l.split("-")[1]?.toUpperCase();
    if (region && REGION_CURRENCY[region]) return REGION_CURRENCY[region];
  }
  return null;
}

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: amount >= 100 ? 0 : 2 }).format(amount);

async function usdRate(currency: string): Promise<number | null> {
  const key = "sop-usd-rates";
  try {
    const cached = JSON.parse(sessionStorage.getItem(key) ?? "null") as { at: number; rates: Record<string, number> } | null;
    if (cached && Date.now() - cached.at < 12 * 3600_000) return cached.rates[currency] ?? null;
  } catch { /* no storage */ }
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD");
    const data = (await res.json()) as { rates?: Record<string, number> };
    if (!data.rates) return null;
    try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), rates: data.rates })); } catch { /* no storage */ }
    return data.rates[currency] ?? null;
  } catch {
    return null;
  }
}

export type LocalPrice = { naira: boolean; main: string; approx: string | null; currency: "NGN" | "USD" };

// fee is in kobo and cents.
export function useLocalPrice(fee: { ngn: number; usd: number } | null | undefined): LocalPrice | null {
  const naira = inNigeria() || !fee?.usd;
  const [approx, setApprox] = useState<string | null>(null);
  useEffect(() => {
    if (!fee || naira) return;
    const cur = localCurrency();
    if (!cur || cur === "USD") return;
    let live = true;
    void usdRate(cur).then((r) => { if (live && r) setApprox(`about ${money((fee.usd / 100) * r, cur)}`); });
    return () => { live = false; };
  }, [fee, naira]);
  if (!fee) return null;
  return naira
    ? { naira: true, main: money(fee.ngn / 100, "NGN"), approx: null, currency: "NGN" }
    : { naira: false, main: money(fee.usd / 100, "USD"), approx, currency: "USD" };
}

export const currencies = ["USD", "SOS", "EUR", "GBP", "KES", "AED"] as const;

// Store whole Somali shillings. Other supported catalog prices use hundredths.
function digits(currency: string) {
  return currency === "SOS" ? 0 : 2;
}
export function parsePrice(value: string, currency: string = "USD"): number | null {
  const decimal = value.trim();
  if (!digits(currency))
    return /^(0|[1-9]\d{0,10})(?:\.0{1,2})?$/.test(decimal) ? Number(decimal) : null;
  const match = /^(0|[1-9]\d{0,8})(?:\.(\d{1,2}))?$/.exec(decimal);
  return match ? Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0")) : null;
}
export function priceInput(minor: number, currency: string) {
  return (minor / 10 ** digits(currency)).toFixed(digits(currency));
}
export function price(minor: number, currency: string, lang: string) {
  const places = digits(currency);
  const format = new Intl.NumberFormat(lang, {
    style: "currency",
    currency,
    currencyDisplay: "code",
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  });
  return format.format(minor / 10 ** places);
}

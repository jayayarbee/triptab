export const currencies = ["INR", "USD", "EUR", "GBP", "AED", "AUD", "CAD", "CHF", "JPY", "SGD", "THB", "MYR", "IDR", "NZD", "KRW", "HKD", "CNY"];

export function digits(currency) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits;
}

export function amountText(amount, currency = "INR") {
  return (amount / 10 ** digits(currency)).toFixed(digits(currency));
}

export function convertMinor(amount, from, to, rate) {
  return Math.round(amount * rate * 10 ** (digits(to) - digits(from)));
}

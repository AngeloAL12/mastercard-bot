const ENDPOINT =
  "https://www.mastercard.com/marketingservices/public/mccom-services/currency-conversions/conversion-rates";

export interface RateResult {
  conversionRate: number;
  fxDate: string;
}

export async function getMastercardRate(): Promise<RateResult> {
  const url = new URL(ENDPOINT);
  url.searchParams.set("exchange_date", "0000-00-00");
  url.searchParams.set("transaction_currency", "USD");
  url.searchParams.set("cardholder_billing_currency", "MXN");
  url.searchParams.set("bank_fee", "0");
  url.searchParams.set("transaction_amount", "1");

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(url.toString(), {
      headers: {
        "User-Agent": "Mozilla/5.0",
        Referer:
          "https://www.mastercard.com/global/en/personal/get-support/currency-exchange-rate-converter.html",
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const json = await response.json();
    const conversionRate = parseFloat(json.data.conversionRate);
    const fxDate: string = json.data.fxDate;

    if (isNaN(conversionRate)) {
      throw new Error(`Invalid conversionRate: ${json.data.conversionRate}`);
    }

    return { conversionRate, fxDate };
  } finally {
    clearTimeout(timeoutId);
  }
}

export function isDateStale(fxDate: string): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const rateDate = new Date(fxDate + "T00:00:00");
  const diffMs = today.getTime() - rateDate.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  return diffDays > 1;
}

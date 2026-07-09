import axios from 'axios';

const ENDPOINT = 'https://www.mastercard.com/marketingservices/public/mccom-services/currency-conversions/conversion-rates';

export interface RateResult {
  conversionRate: number;
  fxDate: string;
}

export async function getMastercardRate(): Promise<RateResult> {
  const { data } = await axios.get(ENDPOINT, {
    params: {
      exchange_date: '0000-00-00',
      transaction_currency: 'USD',
      cardholder_billing_currency: 'MXN',
      bank_fee: '0',
      transaction_amount: '1',
    },
    headers: {
      'User-Agent': 'Mozilla/5.0',
      'Referer': 'https://www.mastercard.com/global/en/personal/get-support/currency-exchange-rate-converter.html',
    },
    timeout: 10000,
  });

  const conversionRate = parseFloat(data.data.conversionRate);
  const fxDate: string = data.data.fxDate;

  if (isNaN(conversionRate)) {
    throw new Error(`Invalid conversionRate: ${data.data.conversionRate}`);
  }

  return { conversionRate, fxDate };
}

export function isDateStale(fxDate: string): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const rateDate = new Date(fxDate + 'T00:00:00');
  const diffMs = today.getTime() - rateDate.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  return diffDays > 1;
}

import cron from 'node-cron';
import { getMastercardRate, isDateStale } from './mastercardRate';
import { sendMessage } from './telegram';

async function fetchAndNotify(): Promise<void> {
  try {
    const { conversionRate, fxDate } = await getMastercardRate();

    if (isDateStale(fxDate)) {
      await sendMessage(`⚠️ Tipo de cambio desactualizado. Fecha del rate: ${fxDate}`);
      return;
    }

    const formatted = conversionRate.toFixed(4);
    await sendMessage(`💵 USD → MXN (Mastercard): $${formatted} — ${fxDate}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('fetchAndNotify error:', msg);
    try {
      await sendMessage(`⚠️ No pude obtener el tipo de cambio hoy. Error: ${msg}`);
    } catch (telegramErr) {
      console.error('Failed to send error message to Telegram:', telegramErr);
    }
  }
}

export function startCron(): void {
  // 7:00 AM America/Tijuana every day
  cron.schedule('0 7 * * *', fetchAndNotify, {
    timezone: 'America/Tijuana',
  });

  console.log('Cron scheduled: 7:00 AM America/Tijuana daily');
}

export { fetchAndNotify };

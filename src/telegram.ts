import axios from 'axios';

const BASE_URL = 'https://api.telegram.org';

export async function sendMessage(text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    throw new Error('Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID');
  }

  await axios.post(`${BASE_URL}/bot${token}/sendMessage`, {
    chat_id: chatId,
    text,
  });
}

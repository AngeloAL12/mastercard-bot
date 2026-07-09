import 'dotenv/config';
import { startCron, fetchAndNotify } from './cron';

const args = process.argv.slice(2);

if (args.includes('--now')) {
  fetchAndNotify().then(() => process.exit(0));
} else {
  startCron();
  console.log('mc-rate-bot running...');
}

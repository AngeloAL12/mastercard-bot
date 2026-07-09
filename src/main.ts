import { startCron, fetchAndNotify } from "./cron.ts";

if (Deno.args.includes("--now")) {
  await fetchAndNotify();
  Deno.exit(0);
} else {
  startCron();
  console.log("mc-rate-bot running...");
}

import { getCalendarPrices } from './src/services/amadeusService';

async function run() {
  console.log("Fetching calendar prices...");
  const prices = await getCalendarPrices('LHR', 'DEL');
  console.log("Prices:", prices);
}

run().catch(console.error);

// The shop at work: its applications calling doze-cloud until the time is up. Live draws its map from this; run it for half an hour
// after seed.ts (charts need the time) and keep it running while shoot.ts takes the pictures.
//   bun scripts/captures/aws/traffic.ts <endpoint> <seconds> [times as busy: 5 while the Lab is photographed]
import * as cloudwatch from "./services/cloudwatch";
import { as, courier, every, fulfil, office, orders, packing, payments, web } from "./work";

const [, seconds = "600", busy = "1"] = process.argv.slice(2);
const end = Date.now() + Number(seconds) * 1000;
await Promise.all([
  every("web-shop", 5_000 / Number(busy), web, end),
  every("orders-api", 4_000 / Number(busy), orders, end),
  every("packing-app", 9_000 / Number(busy), packing, end),
  every("courier-app", 8_000 / Number(busy), courier, end),
  every("payments", 7_000 / Number(busy), payments, end),
  every("back-office", 9_000 / Number(busy), office, end),
  every("metrics", 60_000, () => cloudwatch.now(as("back-office")), end),
  every("fulfilment", 130_000, fulfil, end),
]);

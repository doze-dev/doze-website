// Kinesis: the clicks of the web shop, read by two consumers.
import type { Aws } from "../client";
import { type Shot, scrollTo } from "../shot";
import { PRODUCTS } from "../shop";

const SEARCHES = ["oat drink", "sourdough", "pasta", "lemons", "coffee beans", "spinach", "olive oil", "basmati"];

/** The `n`th click: a page, a search, a product put in the basket. */
export function click(n: number) {
  const p = PRODUCTS[(n * 7) % PRODUCTS.length]!;
  const session = `s-${(((n * 37) % 23) + 4096).toString(16)}`;
  const kind = n % 6;
  const what = kind === 1 ? { event: "search", q: SEARCHES[n % SEARCHES.length], results: 3 + (n % 9) } : kind === 3 ? { event: "add_to_basket", sku: p.sku, qty: 1 + (n % 3) } : kind === 5 ? { event: "slot_chosen", slot: `${8 + (n % 6) * 2}:00` } : { event: "page_view", page: `/p/${p.sku}`, from: kind === 0 ? "home" : "search" };
  return { Data: btoa(JSON.stringify({ ...what, session, at: new Date().toISOString() })), PartitionKey: session };
}

export async function seed(aws: Aws): Promise<void> {
  const make = async (StreamName: string, input: object) => aws.json("kinesis", "CreateStream", { StreamName, ...input });
  await make("clickstream", { ShardCount: 4 });
  await make("search-queries", { ShardCount: 1 });
  await make("van-positions", { StreamModeDetails: { StreamMode: "ON_DEMAND" } });
  await aws.json("kinesis", "AddTagsToStream", { StreamName: "clickstream", Tags: { app: "market", team: "web" } });
  await aws.json("kinesis", "IncreaseStreamRetentionPeriod", { StreamName: "clickstream", RetentionPeriodHours: 72 });
  const StreamARN = (await aws.json("kinesis", "DescribeStreamSummary", { StreamName: "clickstream" })).StreamDescriptionSummary.StreamARN;
  for (const ConsumerName of ["recommendations", "search-ranking"]) await aws.json("kinesis", "RegisterStreamConsumer", { StreamARN, ConsumerName });
  for (let i = 0; i < 6; i++) await aws.json("kinesis", "PutRecords", { StreamName: "clickstream", Records: Array.from({ length: 40 }, (_, k) => click(i * 40 + k)) });
}

export const shots: Shot[] = [
  { file: "aws-kinesis", path: "/resources/kinesis/streams/clickstream?tab=viewer", before: async (page) => {
  await page.getByTestId("viewer-get").click();
  await page.getByTestId("viewer-records").waitFor();
  await scrollTo(page, "Shard and starting position");
  } },
];

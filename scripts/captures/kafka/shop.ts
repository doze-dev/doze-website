// The grocery shop behind the broker captures: topics, a morning of history, schemas, then producers and consumer
// groups that keep going until this is stopped (Ctrl-C). Point it at a throwaway broker only.
//   bun add kafkajs && bun shop.ts <broker host:port> [<schema registry url>]
import { Kafka, Partitioners, logLevel, type Producer } from "kafkajs";

const [broker, registry] = process.argv.slice(2);
if (!broker) throw new Error("usage: bun shop.ts <broker host:port> [<schema registry url>]");
const client = (clientId: string) => new Kafka({ clientId, brokers: [broker], logLevel: logLevel.ERROR });

let state = 20261226;
const rnd = () => ((state = (state * 48271) % 2147483647) / 2147483647);
const pick = <T>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const hex = (n: number) => Array.from({ length: n }, () => int(0, 15).toString(16)).join("");

const goods = [
  ["oat-milk", "Oat milk, 1 l", 1.95], ["sourdough", "Sourdough loaf", 3.8], ["vine-tomatoes", "Vine tomatoes, 500 g", 2.2],
  ["basil", "Basil, potted", 1.6], ["chickpeas", "Chickpeas, 400 g", 0.95], ["lemons", "Lemons, 4", 1.4], ["olive-oil", "Olive oil, 500 ml", 7.9],
  ["baby-spinach", "Baby spinach, 200 g", 1.75], ["red-lentils", "Red lentils, 1 kg", 2.6], ["coffee-beans", "Coffee beans, 250 g", 6.4],
  ["apples", "Apples, 6", 2.1], ["dark-chocolate", "Dark chocolate, 100 g", 2.3], ["mushrooms", "Chestnut mushrooms, 250 g", 1.45],
  ["basmati-rice", "Basmati rice, 1 kg", 3.1], ["mangoes", "Alphonso mangoes, 6", 8.5], ["paneer", "Paneer, 226 g", 2.75],
] as [string, string, number][];
const people = [["asha", "Asha Verma"], ["tom", "Tom Whitfield"], ["lena", "Lena Brandt"], ["mateo", "Mateo Ruiz"], ["noor", "Noor Haddad"], ["ines", "Inês Duarte"], ["kofi", "Kofi Mensah"], ["mei", "Mei Tanaka"], ["ola", "Ola Nowak"], ["priya", "Priya Raman"]];
const streets = ["12 Orchard Lane", "4 Mill Road", "31 Station Street", "8 Harbour View", "77 Linden Avenue", "2 Chapel Row"];
const riders = ["Sam", "Yusuf", "Greta", "Luis"];

const topics: { topic: string; numPartitions: number; config?: Record<string, string> }[] = [
  { topic: "orders.placed", numPartitions: 3 }, { topic: "payments.settled", numPartitions: 3 },
  { topic: "stock.changed", numPartitions: 3 }, { topic: "deliveries.updated", numPartitions: 2 },
  { topic: "emails.sent", numPartitions: 1 }, { topic: "clicks", numPartitions: 6, config: { "retention.ms": "86400000" } },
  { topic: "baskets.updated", numPartitions: 3 }, { topic: "refunds.issued", numPartitions: 1 },
  { topic: "products", numPartitions: 1, config: { "cleanup.policy": "compact" } }, { topic: "reviews.posted", numPartitions: 1 },
];

// ---- schemas (JSON Schema): orders.placed grew twice -------------------------------------------------------------
const str = { type: "string" }, num = { type: "number" }, whole = { type: "integer" };
const object = (title: string, properties: object, required: string[]) =>
  ({ $schema: "http://json-schema.org/draft-07/schema#", title, type: "object", properties, required, additionalProperties: false });
const line = { type: "object", properties: { sku: str, name: str, quantity: whole, price: num }, required: ["sku", "quantity", "price"] };
const order1 = { order: str, customer: str, placed_at: str, lines: { type: "array", items: line }, total: num, currency: str };
const orderKeys = Object.keys(order1);
const schemas: [string, object[]][] = [
  ["orders.placed-value", [
    object("OrderPlaced", order1, orderKeys),
    object("OrderPlaced", { ...order1, slot: str, address: str }, orderKeys),
    object("OrderPlaced", { ...order1, slot: str, address: str, note: str }, orderKeys)]],
  ["payments.settled-value", [object("PaymentSettled", { payment: str, order: str, method: { enum: ["card", "wallet", "voucher"] }, amount: num, currency: str, settled_at: str }, ["payment", "order", "amount", "currency"])]],
  ["stock.changed-value", [
    object("StockChanged", { sku: str, change: whole, on_hand: whole }, ["sku", "change", "on_hand"]),
    object("StockChanged", { sku: str, change: whole, on_hand: whole, reason: { enum: ["sold", "delivery", "returned", "count"] }, shelf: str }, ["sku", "change", "on_hand"])]],
  ["deliveries.updated-value", [object("DeliveryUpdated", { order: str, state: { enum: ["packed", "on_the_way", "delivered"] }, rider: str, eta_minutes: whole }, ["order", "state"])]],
  ["products-value", [object("Product", { sku: str, name: str, price: num, vegan: { type: "boolean" } }, ["sku", "name", "price"])]],
];
const ids: Record<string, number> = {};
async function register() {
  for (const [subject, versions] of schemas)
    for (const s of versions) {
      const r = await fetch(`${registry}/subjects/${subject}/versions`, {
        method: "POST", headers: { "content-type": "application/vnd.schemaregistry.v1+json", "user-agent": "shop-api" },
        body: JSON.stringify({ schemaType: "JSON", schema: JSON.stringify(s) }),
      });
      const j = (await r.json()) as any;
      if (!r.ok) throw new Error(`${subject}: ${JSON.stringify(j)}`);
      ids[subject] = j.id;
    }
}
/** A value as a serializer with the registry writes it (0, the schema's id, the JSON); plain JSON without a schema. */
function encode(topic: string, v: object) {
  const json = Buffer.from(JSON.stringify(v));
  const id = ids[`${topic}-value`];
  if (!id) return json;
  const head = Buffer.alloc(5);
  head.writeUInt32BE(id, 1);
  return Buffer.concat([head, json]);
}

// ---- events ------------------------------------------------------------------------------------------------------
type Event = { topic: string; key: string; value: object; headers: Record<string, string>; at: number };
let orderNo = 48210, payNo = 90417;
const stock: Record<string, number> = Object.fromEntries(goods.map(([sku]) => [sku, int(40, 220)]));
const round = (n: number) => Math.round(n * 100) / 100;
const ev = (topic: string, key: string, value: object, at: number, source: string, trace: string): Event =>
  ({ topic, key, value, at, headers: { source, trace_id: trace, content_type: "application/json" } });

/** One order and what follows from it. */
function order(at: number): Event[] {
  const [who] = pick(people), id = `ord-${orderNo++}`, trace = hex(16), out: Event[] = [];
  const lines = [...new Set(Array.from({ length: int(1, 4) }, () => pick(goods)))].map(([sku, name, price]) => ({ sku, name, quantity: int(1, 3), price }));
  const total = round(lines.reduce((t, l) => t + l.price * l.quantity, 0));
  const slot = int(8, 19);
  out.push(ev("baskets.updated", who, { customer: who, items: lines.length, total }, at - 40_000, "web", trace));
  out.push(ev("orders.placed", id, {
    order: id, customer: who, placed_at: new Date(at).toISOString(), lines, total, currency: "GBP",
    slot: `${String(slot).padStart(2, "0")}:00-${String(slot + 1).padStart(2, "0")}:00`, address: pick(streets), ...(rnd() < 0.2 ? { note: "Please ring the bell" } : {}),
  }, at, "checkout", trace));
  for (const l of lines) out.push(ev("stock.changed", l.sku, { sku: l.sku, change: -l.quantity, on_hand: (stock[l.sku] = Math.max(6, stock[l.sku] - l.quantity)), reason: "sold", shelf: `${"ABCD"[l.sku.length % 4]}${(l.sku.length % 7) + 1}` }, at + 300, "warehouse", trace));
  out.push(ev("payments.settled", id, { payment: `pay-${payNo++}`, order: id, method: pick(["card", "card", "wallet", "voucher"]), amount: total, currency: "GBP", settled_at: new Date(at + 1400).toISOString() }, at + 1400, "payments", trace));
  out.push(ev("emails.sent", who, { to: `${who}@example.com`, subject: `Your order ${id}`, template: "order-confirmed" }, at + 2100, "mailer", trace));
  if (rnd() < 0.7) out.push(ev("deliveries.updated", id, { order: id, state: pick(["packed", "on_the_way", "delivered"]), rider: pick(riders), eta_minutes: int(5, 45) }, at + 9000, "delivery", trace));
  if (rnd() < 0.04) out.push(ev("refunds.issued", id, { order: id, amount: lines[0].price, currency: "GBP", reason: pick(["Arrived bruised", "Out of stock", "Missing item"]) }, at + 20_000, "support", trace));
  if (rnd() < 0.08) out.push(ev("reviews.posted", lines[0].sku, { sku: lines[0].sku, stars: int(3, 5), text: pick(["Fresh and quick", "Lovely, will order again", "Just as described", "Good value"]), by: who }, at + 60_000, "web", trace));
  return out;
}
const click = (at: number): Event => {
  const [who] = pick(people), [sku] = pick(goods);
  return ev("clicks", `visit-${hex(4)}`, { customer: who, page: pick(["/", "/offers", `/products/${sku}`, `/products/${sku}`, "/basket"]), device: pick(["phone", "phone", "laptop", "tablet"]), ms_on_page: int(900, 42_000) }, at, "web", hex(16));
};
const product = ([sku, name, price]: [string, string, number], at: number) =>
  ev("products", sku, { sku, name, price, vegan: sku !== "paneer" }, at, "catalog", hex(16));

/** Each program of the shop is a client of its own, named as the `source` header says. */
const programs = new Map<string, Promise<Producer>>();
const program = (name: string) =>
  programs.get(name) ?? programs.set(name, (async () => {
    const p = client(name).producer({ createPartitioner: Partitioners.DefaultPartitioner });
    await p.connect();
    return p;
  })()).get(name)!;
async function send(events: Event[]) {
  for (const [source, mine] of Map.groupBy(events, (e) => e.headers.source)) {
    const by = Map.groupBy(mine, (e) => e.topic);
    await (await program(source)).sendBatch({ topicMessages: [...by].map(([topic, es]) => ({ topic, messages: es.map((e) => ({ key: e.key, value: encode(topic, e.value), headers: e.headers, timestamp: String(Math.round(e.at)) })) })) });
  }
}

// ---- go ----------------------------------------------------------------------------------------------------------
const admin = client("shop-setup").admin();
await admin.connect();
await admin.createTopics({ topics: topics.map((t) => ({ topic: t.topic, numPartitions: t.numPartitions, configEntries: Object.entries(t.config ?? {}).map(([name, value]) => ({ name, value })) })) });
if (registry) await register();

const now = Date.now(), hours = 5, past: Event[] = [];
for (const g of goods) past.push(product(g, now - hours * 3.6e6));
for (let i = 0; i < 640; i++) past.push(...order(now - 90_000 - (1 - (i + rnd()) / 640) * hours * 3.6e6));
for (let i = 0; i < 4200; i++) past.push(click(now - rnd() * hours * 3.6e6));
past.sort((a, b) => a.at - b.at);
for (let i = 0; i < past.length; i += 400) await send(past.slice(i, i + 400).filter((e) => e.at <= now));
await admin.disconnect();
console.log(`history written: ${past.length} records`);

// Groups: each its own client; `analytics` handles a click far slower than they come, so it is behind.
const groups: [string, string[], number, number][] = [ // group, topics, members, ms per record
  ["payments", ["orders.placed"], 2, 0], ["warehouse", ["orders.placed", "refunds.issued"], 2, 0],
  ["delivery-planner", ["payments.settled"], 1, 0], ["mailer", ["orders.placed", "deliveries.updated"], 1, 0],
  ["search-index", ["products", "stock.changed"], 1, 0], ["analytics", ["clicks"], 2, 4500],
];
for (const [groupId, on, members, ms] of groups)
  for (let n = 1; n <= members; n++) {
    const c = client(`${groupId}-${n}`).consumer({ groupId, sessionTimeout: 30_000, maxWaitTimeInMs: 2000 });
    await c.connect();
    await c.subscribe({ topics: on, fromBeginning: true });
    const seen: Record<number, number> = {};
    await c.run({
      autoCommitInterval: 2000, partitionsConsumedConcurrently: 3,
      eachMessage: async ({ partition }) => { if (ms && (seen[partition] = (seen[partition] ?? 0) + 1) > 380 + partition * 47) await Bun.sleep(ms); },
    });
  }

console.log("live");
const every = (ms: () => number, f: () => Promise<unknown>) => { const go = () => setTimeout(() => f().catch(console.error).finally(go), ms()); go(); };
// An order, then what follows from it, each when it happens: stock at once, the payment a second later, the delivery after.
every(() => int(1300, 2600), async () => {
  const start = Date.now();
  for (const [at, es] of Map.groupBy(order(start), (e) => Math.max(0, e.at - start)))
    setTimeout(() => send(es.map((e) => ({ ...e, at: Date.now() }))).catch(console.error), at);
});
every(() => int(250, 900), () => send([click(Date.now())]));
every(() => 25_000, () => { const g = pick(goods); return send([product([g[0], g[1], round(g[2] * (0.9 + rnd() * 0.2))], Date.now())]); });

// The API of a small grocery shop: products and orders in Postgres, the product list kept in the cache.
import { SQL, RedisClient } from "bun";

const sql = new SQL(process.env.DATABASE_URL!, { max: 2, idleTimeout: 2 });
const cache = () => new RedisClient(process.env.REDIS_URL!);
const goods: [string, string, number, number][] = [
  ["oat-milk", "Oat milk, 1 l", 195, 140], ["sourdough", "Sourdough loaf", 380, 24], ["tomatoes", "Vine tomatoes, 500 g", 220, 86],
  ["basil", "Basil, potted", 160, 31], ["chickpeas", "Chickpeas, 400 g", 95, 212], ["lemons", "Lemons, 4", 140, 77],
  ["olive-oil", "Olive oil, 500 ml", 790, 45], ["spinach", "Baby spinach, 200 g", 175, 52], ["red-lentils", "Red lentils, 1 kg", 260, 118],
  ["coffee", "Coffee beans, 250 g", 640, 63], ["apples", "Apples, 6", 210, 94], ["dark-chocolate", "Dark chocolate, 100 g", 230, 150],
];

await sql`create table if not exists products (slug text primary key, name text, pence int, stock int)`;
await sql`create table if not exists orders (id int generated always as identity (start 210), total int, lines jsonb, at timestamptz default now())`;
for (const [slug, name, pence, stock] of goods)
  await sql`insert into products values (${slug}, ${name}, ${pence}, ${stock}) on conflict do nothing`;
// A year of orders behind today's, so "bought together" has something to count.
const slugs = goods.map(([slug]) => slug);
await sql`insert into orders (total, lines, at)
  select 200 + (random() * 4000)::int,
    jsonb_build_object((${sql.array(slugs, "text")})[1 + (random() * 11)::int], 1, (${sql.array(slugs, "text")})[1 + (random() * 11)::int], 2), now() - random() * interval '365 days'
  from generate_series(1, 48000) where not exists (select 1 from orders)`;

const say = (level: string, words: string) => console.log(`${level.padEnd(5)}${words}`);

async function products() {
  const c = cache();
  try {
    const kept = await c.get("products");
    if (kept) return { from: "cache", list: JSON.parse(kept) };
    const list = await sql`select slug, name, pence, stock from products order by name`;
    await c.set("products", JSON.stringify(list));
    await c.expire("products", 15);
    return { from: "db", list };
  } finally { c.close(); }
}

async function answer(req: Request, url: URL): Promise<[Response, string]> {
  const path = url.pathname.replace(/^\/api/, "");
  if (path === "/products") {
    const { from, list } = await products();
    return [Response.json(list), `${list.length} products from ${from}`];
  }
  if (path.startsWith("/products/")) {
    const [one] = await sql`select slug, name, pence, stock from products where slug = ${path.slice(10)}`;
    if (one) {
      const [also] = await sql`select key as slug, count(*)::int as times from (select lines from orders order by id desc limit ${3000 + Math.floor(Math.random() * 9000)}) recent,
        jsonb_each(lines) where lines ? ${one.slug} and key <> ${one.slug} group by key order by times desc limit 1`;
      return [Response.json({ ...one, bought_with: also?.slug }), `${one.name}; often with ${also?.slug ?? "nothing yet"}`];
    }
    return [Response.json({ error: "no such product" }, { status: 404 }), "no such product"];
  }
  if (path === "/orders" && req.method === "POST") {
    const lines = (await req.json()) as Record<string, number>;
    let total = 0;
    for (const [slug, n] of Object.entries(lines)) {
      const [p] = await sql`update products set stock = greatest(stock - ${n}, 20) where slug = ${slug} returning pence`;
      total += (p?.pence ?? 0) * n;
    }
    const [o] = await sql`insert into orders (total, lines) values (${total}, ${lines}) returning id`;
    if (req.headers.get("x-receipt")) await receipt(o.id, total);
    return [Response.json({ order: o.id, total: total / 100 }, { status: 201 }), `order ${o.id}, ${Object.keys(lines).length} lines, £${(total / 100).toFixed(2)}`];
  }
  return [new Response("not found", { status: 404 }), ""];
}

const receipt = (id: number, total: number) =>
  fetch(`${process.env.MAIL_URL}/api/v1/send`, {
    method: "POST",
    body: JSON.stringify({
      From: { Name: "Market", Email: "orders@example.com" }, To: [{ Name: "Asha Verma", Email: "asha@example.com" }],
      Subject: `Your order ${id}`, Text: `Thank you. Order ${id}, £${(total / 100).toFixed(2)}, arrives today.`,
    }),
  });

Bun.serve({
  port: 3000,
  async fetch(req) {
    const at = performance.now();
    const url = new URL(req.url);
    const [res, words] = await answer(req, url).catch((e): [Response, string] => [new Response("error", { status: 500 }), String(e)]);
    const ms = Math.max(1, Math.round(performance.now() - at));
    say(res.status >= 500 ? "error" : res.status >= 400 ? "warn" : "info", `${req.method.padEnd(4)} ${url.pathname.replace(/^\/api/, "").padEnd(24)} ${res.status}  ${String(ms).padStart(3)} ms  ${words}`);
    return res;
  },
});
say("info", "listening on 3000");

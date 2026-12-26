// DynamoDB: the tables the stacks make, with the shop's orders, products, stock, baskets, sessions and slots in them.
import type { Aws, Json } from "../client";
import { type Shot, scrollTo } from "../shot";
import { day, order, PEOPLE, PRODUCTS } from "../shop";

/** A plain value as DynamoDB's typed JSON. */
export function typed(v: unknown): Json {
  if (typeof v === "string") return { S: v };
  if (typeof v === "number") return { N: String(v) };
  if (typeof v === "boolean") return { BOOL: v };
  if (Array.isArray(v)) return { L: v.map(typed) };
  return { M: item(v as Json) };
}
export const item = (o: Json): Json => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typed(v)]));
export const put = (aws: Aws, TableName: string, o: Json) => aws.json("dynamodb", "PutItem", { TableName, Item: item(o) });

export const orderItem = (n: number): Json => {
  const o = order(n);
  return { orderId: o.id, customer: o.customer.email, placedAt: o.placed, status: o.status, total: o.total / 100, slot: o.slot, town: o.customer.town, lines: o.lines.map((l) => ({ sku: l.sku, name: l.name, qty: l.qty })) };
};
export const basket = (n: number): Json => {
  const o = order(n);
  return { basketId: `bsk-${(7340 + n * 13).toString(16)}${(n * 7919).toString(16).padStart(5, "0")}`, customer: o.customer.email, items: o.lines.map((l) => ({ sku: l.sku, qty: l.qty })), total: o.total / 100, expiresAt: Math.floor(Date.now() / 1000) + 259_200 - n * 900 };
};

export async function seed(aws: Aws): Promise<void> {
  for (let n = 0; n < 48; n++) await put(aws, "orders", orderItem(n));
  for (const [i, p] of PRODUCTS.entries()) {
    await put(aws, "products", { sku: p.sku, name: p.name, aisle: p.aisle, unit: p.unit, price: p.price / 100, photo: `products/${p.name.toLowerCase().replaceAll(" ", "-")}.jpg`, onSale: i % 5 === 0 });
    await put(aws, "stock", { sku: p.sku, onShelf: 40 + ((i * 53) % 160), reserved: (i * 7) % 12, reorderAt: 30, countedAt: day() });
  }
  for (let n = 0; n < 14; n++) await put(aws, "baskets", basket(n));
  for (let n = 0; n < 11; n++) await put(aws, "sessions", { sessionId: `ses-${(918_273 + n * 104_729).toString(36)}`, customer: PEOPLE[n % PEOPLE.length]!.email, device: ["phone", "laptop", "tablet"][n % 3], seenAt: order(n).placed, expiresAt: Math.floor(Date.now() / 1000) + 3600 * (n + 1) });
  for (const d of [0, -1, -2]) for (let h = 8; h < 20; h += 2) await put(aws, "delivery-slots", { day: day(d), slot: `${String(h).padStart(2, "0")}:00`, van: `van-${1 + (h % 3)}`, places: 12, taken: Math.max(0, 11 + d * 4 - (h % 5)) });
}

export const shots: Shot[] = [
  { file: "aws-dynamodb", path: "/resources/dynamodb/tables/orders?do=explore", before: (page) => scrollTo(page, /^Items returned/) },
  { file: "aws-dynamodb-2", path: "/resources/dynamodb/tables/orders" },
  { file: "aws-dynamodb-streams", path: "/resources/dynamodb/tables/orders?tab=exports" },
];

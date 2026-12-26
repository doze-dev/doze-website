// SSM: the shop's settings as parameters, by service, a few with a history.
import type { Aws } from "../client";
import type { Shot } from "../shot";

const PARAMETERS: [name: string, value: string, about: string, type?: string][] = [
  ["/market/web/free-delivery-from", "40.00", "Baskets over this many pounds are delivered free"],
  ["/market/web/basket-expires-hours", "72", "How long a basket nobody touches is kept"],
  ["/market/web/banner", "Seville oranges are in: two nets for £3", "The line at the top of the shop"],
  ["/market/web/featured-skus", "FV-TOM-V,BK-SOU-1,DR-COF-1,PN-OIL-1", "The four products on the front page", "StringList"],
  ["/market/orders/max-lines", "60", "The most lines one order may have"],
  ["/market/orders/slot-hold-minutes", "15", "How long a delivery slot is held at the till"],
  ["/market/orders/database-url", "postgres://orders-db.market.internal:5432/orders", "Where the orders are kept", "SecureString"],
  ["/market/packing/bags-per-crate", "6", "Bags that fit one crate"],
  ["/market/packing/cold-pack-from-celsius", "18", "Add a cold pack above this temperature"],
  ["/market/couriers/areas", "Harbour,Old Town,Mill Lane,Orchard,Quay Side", "Where the shop delivers", "StringList"],
  ["/market/couriers/depot", "51.4545,-2.5879", "Where the vans start"],
  ["/market/email/from", "orders@example.com", "The address the shop writes from"],
];

export async function seed(aws: Aws): Promise<void> {
  for (const [Name, Value, Description, Type = "String"] of PARAMETERS) await aws.json("ssm", "PutParameter", { Name, Value, Description, Type, Tags: [{ Key: "app", Value: "market" }] });
  for (const Value of ["45.00", "35.00"]) await aws.json("ssm", "PutParameter", { Name: PARAMETERS[0]![0], Value, Type: "String", Overwrite: true });
  await aws.json("ssm", "PutParameter", { Name: "/market/web/banner", Value: "Blood oranges are in: two nets for £3", Type: "String", Overwrite: true });
}

export const shots: Shot[] = [{ file: "aws-ssm", path: "/resources/ssm/parameters" }];

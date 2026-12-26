// Market, the small online grocery shop every capture shows: what it sells, who buys (invented people, all at example.com) and its
// orders. Vegetarian food only.
export const PRODUCTS = [
  { sku: "FV-TOM-V", name: "Vine tomatoes", price: 249, unit: "500 g", aisle: "Fruit and veg" },
  { sku: "FV-SPN-B", name: "Baby spinach", price: 180, unit: "240 g", aisle: "Fruit and veg" },
  { sku: "FV-AVO-2", name: "Ripe avocados", price: 210, unit: "2 pack", aisle: "Fruit and veg" },
  { sku: "FV-BAN-6", name: "Bananas", price: 115, unit: "6 pack", aisle: "Fruit and veg" },
  { sku: "FV-LEM-4", name: "Lemons", price: 140, unit: "4 pack", aisle: "Fruit and veg" },
  { sku: "FV-POT-2K", name: "White potatoes", price: 165, unit: "2 kg", aisle: "Fruit and veg" },
  { sku: "BK-SOU-1", name: "Sourdough loaf", price: 380, unit: "800 g", aisle: "Bakery" },
  { sku: "BK-CIN-2", name: "Cinnamon buns", price: 320, unit: "2 pack", aisle: "Bakery" },
  { sku: "DY-OAT-1", name: "Oat drink", price: 190, unit: "1 l", aisle: "Chilled" },
  { sku: "DY-YOG-1", name: "Natural yoghurt", price: 225, unit: "500 g", aisle: "Chilled" },
  { sku: "PN-PAS-1", name: "Fusilli pasta", price: 145, unit: "500 g", aisle: "Pantry" },
  { sku: "PN-OIL-1", name: "Olive oil", price: 795, unit: "500 ml", aisle: "Pantry" },
  { sku: "PN-RIC-1", name: "Basmati rice", price: 285, unit: "1 kg", aisle: "Pantry" },
  { sku: "DR-COF-1", name: "Coffee beans", price: 720, unit: "340 g", aisle: "Drinks" },
  { sku: "DR-TEA-80", name: "Breakfast tea", price: 310, unit: "80 bags", aisle: "Drinks" },
];

export const PEOPLE = [
  { name: "Maya Lindgren", email: "maya.lindgren@example.com", town: "Harbour Street" },
  { name: "Theo Marsh", email: "theo.marsh@example.com", town: "Mill Lane" },
  { name: "Ines Duarte", email: "ines.duarte@example.com", town: "Orchard Road" },
  { name: "Arjun Pillai", email: "arjun.pillai@example.com", town: "Station Road" },
  { name: "Hana Morita", email: "hana.morita@example.com", town: "Quay Side" },
  { name: "Felix Brandt", email: "felix.brandt@example.com", town: "Park View" },
  { name: "Leila Haddad", email: "leila.haddad@example.com", town: "Canal Walk" },
  { name: "Owen Price", email: "owen.price@example.com", town: "Elm Close" },
  { name: "Sofia Renner", email: "sofia.renner@example.com", town: "Bridge Street" },
  { name: "Noah Whitlock", email: "noah.whitlock@example.com", town: "Church Hill" },
];

export type Order = { id: string; placed: string; customer: (typeof PEOPLE)[number]; lines: { sku: string; name: string; qty: number; price: number }[]; total: number; slot: string; status: string };

const MINUTE = 60_000;
export const FIRST_ORDER = 20418;

const START = Date.now();

/** The `n`th order before the shop's data was made (0 is the newest; -1, -2… come after it, placed now). What is in it depends only on `n`. */
export function order(n: number): Order {
  const number = FIRST_ORDER - n;
  const size = 3 + ((number * 7) % 5);
  const lines = Array.from({ length: size }, (_, i) => {
    const p = PRODUCTS[(number * 3 + i * 4) % PRODUCTS.length]!;
    return { sku: p.sku, name: p.name, qty: 1 + ((number + i) % 3), price: p.price };
  });
  const placed = new Date(n < 0 ? Date.now() : START - (n * 23 + 4 + (number % 9)) * MINUTE);
  const hour = 8 + (number % 6) * 2;
  return {
    id: `MK-${number}`,
    placed: placed.toISOString().slice(0, 19) + "Z",
    customer: PEOPLE[number % PEOPLE.length]!,
    lines,
    total: lines.reduce((sum, l) => sum + l.qty * l.price, 0),
    slot: `${String(hour).padStart(2, "0")}:00 to ${String(hour + 2).padStart(2, "0")}:00`,
    status: n < 4 ? "paid" : n < 8 ? "packing" : n < 12 ? "out for delivery" : number % 11 === 0 ? "refunded" : "delivered",
  };
}

export const pounds = (pence: number) => `£${(pence / 100).toFixed(2)}`;
export const day = (offset = 0) => new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10);

/** A value that looks like a day's trade: quiet at night, a rise at lunch, a peak in the evening; `at` in ms. */
export function trade(at: number, peak: number, seed = 1): number {
  const h = (at / 3_600_000) % 24;
  const bump = (centre: number, width: number) => Math.exp(-((h - centre) ** 2) / (2 * width ** 2));
  const wobble = Math.sin(at / 700_000 + seed * 5) * 0.06 + Math.sin(at / 1_900_000 + seed * 11) * 0.07;
  return Math.max(0, peak * (0.06 + 0.45 * bump(12.5, 2.2) + 0.9 * bump(18.8, 2.4) + wobble * (0.25 + bump(16, 5))));
}

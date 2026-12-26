// S3: photos of what the shop sells, receipts by month, exports, and the web shop's own files.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Aws } from "../client";
import { type Shot, scrollTo } from "../shot";
import { day, order, PRODUCTS, pounds } from "../shop";

/** A one-page PDF of an order, laid out as a receipt. */
export function receipt(n: number): Uint8Array {
  const o = order(n);
  const lines = [["F2 22", "Market"], ["F1 11", `Receipt ${o.id}`], ["F1 11", `${o.customer.name}, ${o.customer.town}`], ["F1 11", ""], ...o.lines.map((l) => ["F1 11", `${l.qty} x ${l.name}   GBP ${((l.qty * l.price) / 100).toFixed(2)}`]), ["F1 11", ""], ["F2 13", `Total   GBP ${(o.total / 100).toFixed(2)}`]];
  const text = `BT 60 760 Td 18 TL ${lines.map(([font, t]) => `/${font} Tf (${t}) Tj T*`).join(" ")} ET`;
  const objects = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>", `<< /Length ${text.length} >>\nstream\n${text}\nendstream`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>"];
  let out = "%PDF-1.4\n";
  const at = objects.map((body, i) => {
    const here = out.length;
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return here;
  });
  const start = out.length;
  out += `xref\n0 7\n0000000000 65535 f \n${at.map((a) => `${String(a).padStart(10, "0")} 00000 n \n`).join("")}trailer << /Size 7 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return new TextEncoder().encode(out);
}

/** Yesterday's sales as the nightly export writes them. */
const sales = (back: number) => {
  const rows = Array.from({ length: 180 + ((back * 37) % 90) }, (_, i) => order(back * 60 + i)).map((o) => `${o.id},${o.placed},${o.lines.length},${(o.total / 100).toFixed(2)},${o.status}`);
  return `order,placed,lines,total_gbp,status\n${rows.join("\n")}\n`;
};

export async function seed(aws: Aws, photos: string): Promise<void> {
  const region = { "x-amz-tagging": "app=market" };
  for (const bucket of ["market-exports", "market-invoices", "market-backups", "market-newsletters"]) await aws.s3("PUT", `/${bucket}`);
  await aws.s3("PUT", "/market-backups?versioning", '<VersioningConfiguration xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><Status>Enabled</Status></VersioningConfiguration>');
  await aws.s3("PUT", "/market-exports?lifecycle", '<LifecycleConfiguration xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><Rule><ID>keep-exports-a-year</ID><Filter><Prefix>sales/</Prefix></Filter><Status>Enabled</Status><Expiration><Days>365</Days></Expiration></Rule></LifecycleConfiguration>');
  await aws.s3("PUT", "/market-product-photos?notification", `<NotificationConfiguration xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><CloudFunctionConfiguration><Id>make-sizes</Id><CloudFunction>${aws.arn("lambda", "function:resize-photo")}</CloudFunction><Event>s3:ObjectCreated:*</Event><Filter><S3Key><FilterRule><Name>prefix</Name><Value>products/</Value></FilterRule></S3Key></Filter></CloudFunctionConfiguration></NotificationConfiguration>`);

  const name = (sku: string) => PRODUCTS.find((p) => p.sku === sku)?.name.toLowerCase().replaceAll(" ", "-");
  for (const file of (await readdir(photos)).filter((f) => /\.jpe?g$/.test(f)).sort()) {
    const called = name(file.replace(/\.\w+$/, ""));
    if (called) await aws.s3("PUT", `/market-product-photos/products/${called}.jpg`, await readFile(join(photos, file)), { "content-type": "image/jpeg", "cache-control": "public, max-age=604800", ...region });
  }
  await aws.s3("PUT", "/market-product-photos/banners/winter-oranges.svg", '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="400"><rect width="1600" height="400" fill="#f5a524"/></svg>', { "content-type": "image/svg+xml" });

  for (let n = 0; n < 26; n++) await aws.s3("PUT", `/market-receipts/receipts/2026/12/${order(n).id}.pdf`, receipt(n), { "content-type": "application/pdf" });
  for (let n = 1900; n < 1908; n++) await aws.s3("PUT", `/market-receipts/receipts/2026/11/${order(n).id}.pdf`, receipt(n), { "content-type": "application/pdf" });
  for (let back = 1; back <= 9; back++) await aws.s3("PUT", `/market-exports/sales/${day(back)}.csv`, sales(back), { "content-type": "text/csv" });
  for (const [key, rows] of [["stock/stock-count.csv", PRODUCTS.map((p, i) => `${p.sku},${p.name},${40 + ((i * 53) % 160)}`)], ["prices/price-list.csv", PRODUCTS.map((p) => `${p.sku},${p.name},${pounds(p.price)}`)]] as const) await aws.s3("PUT", `/market-exports/${key}`, `${rows.join("\n")}\n`, { "content-type": "text/csv" });
  for (const [key, type, size] of [["assets/shop.css", "text/css", 48_211], ["assets/shop.js", "text/javascript", 212_904], ["fonts/market-sans.woff2", "font/woff2", 38_420], ["index.html", "text/html", 6_318]] as const) await aws.s3("PUT", `/market-web-assets/${key}`, new Uint8Array(size).fill(32), { "content-type": type });
  for (let back = 0; back < 3; back++) await aws.s3("PUT", `/market-backups/orders/${day(back)}.dump`, new Uint8Array(8_400_000 + back * 131_072), { "content-type": "application/octet-stream" });
  await aws.s3("PUT", "/market-invoices/growers/2026/12/greenfield-farm.pdf", receipt(3), { "content-type": "application/pdf" });
  await aws.s3("PUT", "/market-newsletters/2026/12/winter-citrus.html", "<h1>Winter citrus is in</h1>", { "content-type": "text/html" });
}

export const shots: Shot[] = [
  { file: "aws-s3", path: "/resources/s3/buckets/market-product-photos?tab=objects&p=products%2F", before: (page) => scrollTo(page, /^A folder is a shared/) },
  { file: "aws-s3-2", path: "/resources/s3/buckets" },
];

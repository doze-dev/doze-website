// The order confirmation the shop sends: an HTML part, a plain part and the receipt.
import type { Order } from "../shop";
import { pounds } from "../shop";

const wrap = (base64: string) => base64.replace(/(.{76})/g, "$1\r\n");
const b64 = (data: string | Uint8Array) => wrap(Buffer.from(data).toString("base64"));

/** `picture`: a product's photo as a data URI, or nothing (the line then has no picture). */
export function confirmationHtml(o: Order, picture: (sku: string) => string | undefined): string {
  const first = o.customer.name.split(" ")[0];
  const rows = o.lines.map((l) => {
    const src = picture(l.sku);
    return `<tr><td style="padding:6px 0;width:64px">${src ? `<img src="${src}" alt="" width="52" height="52" style="border-radius:10px;object-fit:cover;display:block">` : ""}</td><td style="padding:6px 0"><div style="font-weight:600">${l.name}</div><div style="color:#7a7266;font-size:13px">${l.qty} × ${pounds(l.price)}</div></td><td style="padding:6px 0;text-align:right;font-variant-numeric:tabular-nums">${pounds(l.qty * l.price)}</td></tr>`;
  }).join("");
  return `<!doctype html><html><body style="margin:0;background:#f4efe6;font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#2b2620">
<div style="max-width:560px;margin:0 auto;padding:14px 16px">
<div style="background:#f5a524;border-radius:16px 16px 0 0;padding:16px 28px"><div style="font-size:20px;font-weight:800">Market</div><div style="font-size:26px;font-weight:700;margin-top:6px">Thank you, ${first}. We have your order.</div></div>
<div style="background:#fff;border-radius:0 0 16px 16px;padding:16px 28px 20px">
<p style="margin:0 0 12px;line-height:1.5">Order <b>${o.id}</b> comes to ${o.customer.town} between <b>${o.slot.replace(" to ", "</b> and <b>")}</b>.</p>
<table style="width:100%;border-collapse:collapse;border-top:1px solid #eee5d6">${rows}
<tr><td colspan="2" style="padding:14px 0 0;border-top:1px solid #eee5d6;font-weight:700">Total</td><td style="padding:14px 0 0;border-top:1px solid #eee5d6;text-align:right;font-weight:700">${pounds(o.total)}</td></tr></table>
<p style="margin:14px 0 0"><a href="https://market.example.com/orders/${o.id}" style="background:#2b2620;color:#fff;text-decoration:none;padding:11px 20px;border-radius:999px;font-weight:600;display:inline-block">Follow your order</a></p>
</div></div></body></html>`;
}

export function confirmation(o: Order, from: string, html: string, pdf: Uint8Array): string {
  const text = `Thank you, ${o.customer.name.split(" ")[0]}. We have your order.\n\nOrder ${o.id}, ${o.slot}\n\n${o.lines.map((l) => `${l.qty} x ${l.name}  ${pounds(l.qty * l.price)}`).join("\n")}\n\nTotal ${pounds(o.total)}\n\nFollow it: https://market.example.com/orders/${o.id}\n`;
  return [
    `From: Market <${from}>`,
    `To: ${o.customer.name} <${o.customer.email}>`,
    `Subject: Your order ${o.id} is confirmed`,
    "MIME-Version: 1.0",
    'Content-Type: multipart/mixed; boundary="mk-outer"',
    "",
    "--mk-outer",
    'Content-Type: multipart/alternative; boundary="mk-inner"',
    "",
    ...["--mk-inner", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", b64(text)],
    ...["--mk-inner", "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", b64(html), "--mk-inner--"],
    ...["--mk-outer", `Content-Type: application/pdf; name="${o.id}.pdf"`, `Content-Disposition: attachment; filename="${o.id}.pdf"`, "Content-Transfer-Encoding: base64", "", b64(pdf), "--mk-outer--", ""],
  ].join("\r\n");
}

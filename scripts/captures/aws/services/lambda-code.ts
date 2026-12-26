// The code of the shop's functions: short, and it runs (doze-cloud starts it with the machine's own python3 and node).
export const RECEIPT_PDF = `import json
import logging
import os
import time

log = logging.getLogger()
log.setLevel("INFO")


def handler(event, context):
    """Turns a paid order into a PDF receipt."""
    order = json.loads(event["Records"][0]["Sns"]["Message"]) if "Records" in event else event
    lines = order["lines"]
    started = time.time()
    log.info("order %s: %d lines for %s", order["orderId"], len(lines), order["customer"])

    page = render(order)
    key = f"receipts/{order['placedAt'][:7].replace('-', '/')}/{order['orderId']}.pdf"
    log.info("rendered %s (%d bytes) in %d ms", key, len(page), (time.time() - started) * 1000)
    return {"bucket": os.environ["BUCKET"], "key": key, "bytes": len(page), "total": order["total"]}


def render(order):
    rows = [f"{l['qty']} x {l['name']:<24}{l['qty'] * l['price'] / 100:>8.2f}" for l in order["lines"]]
    text = "\\n".join(["Market", f"Receipt {order['orderId']}", *rows, f"Total {os.environ['CURRENCY']} {order['total'] / 100:.2f}"])
    time.sleep(0.04)
    return b"%PDF-1.7\\n" + text.encode()
`;

export const RESIZE_PHOTO = `const SIZES = [320, 640, 1280];

export const handler = async (event) => {
  const photo = event.Records?.[0]?.s3?.object ?? event;
  const name = photo.key.replace(/^.*\\//, "").replace(/\\.\\w+$/, "");
  console.log(\`\${photo.key}: \${Math.round(photo.size / 1024)} kB, making \${SIZES.length} sizes\`);
  const made = [];
  for (const width of SIZES) {
    await new Promise((r) => setTimeout(r, 15 + width / 40));
    made.push(\`thumbs/\${width}/\${name}.webp\`);
    console.log(\`  \${width} px\`);
  }
  return { photo: photo.key, made };
};
`;

export const TAKE_PAYMENT = `import logging

log = logging.getLogger()
log.setLevel("INFO")


class CardDeclined(Exception):
    pass


def handler(event, context):
    """Charges the card kept for an order."""
    order, total = event["orderId"], event["total"]
    if event.get("card") == "declined":
        log.warning("%s: the bank declined %.2f GBP", order, total / 100)
        raise CardDeclined(f"The bank declined the card for {order}")
    log.info("%s: charged %.2f GBP", order, total / 100)
    return {"paymentId": f"pay_{order[3:]}", "charged": total}
`;

export const STOREFRONT = `const PRODUCTS = {
  "FV-TOM-V": { name: "Vine tomatoes", price: 2.49, unit: "500 g" },
  "BK-SOU-1": { name: "Sourdough loaf", price: 3.8, unit: "800 g" },
  "DR-COF-1": { name: "Coffee beans", price: 7.2, unit: "340 g" },
};

export const handler = async (event) => {
  const sku = event.pathParameters?.sku;
  const body = sku ? PRODUCTS[sku] : Object.entries(PRODUCTS).map(([sku, p]) => ({ sku, ...p }));
  console.log(event.httpMethod ?? event.requestContext?.http?.method, event.path ?? event.rawPath, body ? 200 : 404);
  return { statusCode: body ? 200 : 404, headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? { error: "No such product" }) };
};
`;

/** A function that logs what it was given and answers. */
export const small = (about: string, line: string, answer: string) => `import logging

log = logging.getLogger()
log.setLevel("INFO")


def handler(event, context):
    """${about}"""
    log.info(${line})
    return ${answer}
`;

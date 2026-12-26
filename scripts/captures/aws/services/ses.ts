// SES: the mail the shop sent today. Nothing leaves the machine: doze-cloud keeps each message to read back.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { type Aws, xml } from "../client";
import { type Shot, scrollTo } from "../shot";
import { order, PEOPLE, pounds } from "../shop";
import { receipt } from "./s3";
import { confirmation, confirmationHtml } from "./ses-mail";

const ON_ITS_WAY = `<body style="margin:0;padding:24px;background:#f4efe6;font-family:Helvetica,Arial,sans-serif;color:#2b2620">
<div style="background:#f5a524;border-radius:14px;padding:20px 24px">
  <b>Market</b>
  <h1 style="margin:8px 0 0">On its way, {{name}}</h1>
</div>
<p style="font-size:17px;line-height:1.5">{{van}} left with order <b>{{order}}</b>. It should be with you by <b>{{by}}</b>.</p>`;

const FROM = "orders@example.com";
const rest = (aws: Aws, method: string, path: string, input?: object) => aws.rest("ses", method, `/v2/email${path}`, input);

/** Tells the customer of the `n`th order that the van left. */
export const onItsWay = (aws: Aws, n: number) => rest(aws, "POST", "/outbound-emails", { FromEmailAddress: "Market <deliveries@example.com>", Destination: { ToAddresses: [order(n).customer.email] }, ConfigurationSetName: "orders", Content: { Template: { TemplateName: "order-on-its-way", TemplateData: JSON.stringify({ name: order(n).customer.name.split(" ")[0], order: order(n).id, van: "The green van", by: order(n).slot.slice(-5) }) } } });

export async function seed(aws: Aws, photos: string): Promise<void> {
  await rest(aws, "POST", "/identities", { EmailIdentity: "example.com" });
  for (const address of [FROM, "hello@example.com", "deliveries@example.com"]) await rest(aws, "POST", "/identities", { EmailIdentity: address });
  for (const set of ["orders", "newsletter"]) await rest(aws, "POST", "/configuration-sets", { ConfigurationSetName: set, SuppressionOptions: { SuppressedReasons: ["BOUNCE", "COMPLAINT"] } });
  const events = xml(await aws.query("sns", "CreateTopic", { Name: "mail-events" }), "TopicArn");
  await rest(aws, "POST", "/configuration-sets/orders/event-destinations", { EventDestinationName: "mail-events", EventDestination: { Enabled: true, MatchingEventTypes: ["SEND", "DELIVERY", "BOUNCE", "COMPLAINT"], SnsDestination: { TopicArn: events } } });
  await rest(aws, "POST", "/templates", { TemplateName: "order-on-its-way", TemplateContent: { Subject: "Order {{order}} is on its way", Text: "Hello {{name}},\n\n{{van}} left with order {{order}}. It should be with you by {{by}}.\n\nMarket", Html: ON_ITS_WAY } });
  await rest(aws, "POST", "/templates", { TemplateName: "basket-left-behind", TemplateContent: { Subject: "{{name}}, your basket is still here", Text: "We kept your basket for three days.", Html: "<p>We kept your basket for three days.</p>" } });

  const simple = (to: string, from: string, subject: string, html: string, set = "orders") => rest(aws, "POST", "/outbound-emails", { FromEmailAddress: `Market <${from}>`, Destination: { ToAddresses: [to] }, ConfigurationSetName: set, Content: { Simple: { Subject: { Data: subject }, Body: { Html: { Data: html }, Text: { Data: html.replace(/<[^>]+>/g, " ").trim() } } } } });
  const have = new Set((await readdir(photos)).filter((f) => f.endsWith(".jpg")));
  const pictures = new Map<string, string>();
  for (const l of [0, 1, 3, 6].flatMap((n) => order(n).lines)) if (have.has(`${l.sku}.jpg`)) pictures.set(l.sku, `data:image/jpeg;base64,${(await readFile(join(photos, `${l.sku}.jpg`))).toString("base64")}`);
  const confirm = async (n: number) => {
    const o = order(n);
    await rest(aws, "POST", "/outbound-emails", { ConfigurationSetName: "orders", Content: { Raw: { Data: Buffer.from(confirmation(o, FROM, confirmationHtml(o, (sku) => pictures.get(sku)), receipt(n))).toString("base64") } } });
  };

  await simple(PEOPLE[8]!.email, "hello@example.com", "Welcome to Market", "<h1>Welcome, Sofia</h1><p>Your first delivery is free.</p>", "newsletter");
  await simple("newsletter@example.com", "hello@example.com", "In season: blood oranges, leeks and kale", "<h1>In season this week</h1><p>Blood oranges, leeks and kale.</p>", "newsletter");
  await confirm(6);
  await onItsWay(aws, 9);
  await simple("old.address@simulator.amazonses.com".replace("old.address", "bounce+old-address"), FROM, `Your order ${order(16).id} is confirmed`, `<p>Thank you. Total ${pounds(order(16).total)}.</p>`);
  await confirm(3);
  await onItsWay(aws, 8);
  await simple(order(14).customer.email, FROM, `Your refund for ${order(14).id}`, `<p>We have sent ${pounds(order(14).lines[0]!.price)} back to your card. It takes two or three days.</p>`);
  await confirm(1);
  await onItsWay(aws, 7);
  await simple(PEOPLE[4]!.email, "hello@example.com", "Reset your password", '<p>Hello Hana,</p><p><a href="https://market.example.com/reset">Choose a new password</a>. The link works for one hour.</p>');
  await confirm(0);
}

/** The newest order confirmation. */
const sent = async (aws: Aws) => ((await (await aws.raw("/_doze/ses/messages?subject=confirmed&limit=1", {})).json()) as { messages: { id: string }[] }).messages[0]?.id;

export const shots: Shot[] = [
  { file: "aws-ses", path: "/resources/ses", before: async (page) => {
    await page.getByText(`Your order ${order(0).id} is confirmed`).first().click();
    await scrollTo(page, "Sent mail", 76);
  } },
  { file: "aws-ses-2", path: async (aws) => `/resources/ses/sent/${encodeURIComponent((await sent(aws))!)}`, before: (page) => scrollTo(page, "The message") },
  { file: "aws-ses-v2", path: "/resources/ses/templates/order-on-its-way?tab=preview", before: async (page) => {
    await page.getByTestId("template-data").fill(JSON.stringify({ order: "MK-20411", name: "Theo", van: "The green van", by: "16:00" }, null, 2));
    await page.getByTestId("template-data").blur();
    await page.evaluate(() => window.scrollTo(0, 0));
  } },
];

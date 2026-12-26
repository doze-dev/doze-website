// Secrets Manager: what the shop's services sign in with. The values are generated here and never shown.
import type { Aws } from "../client";
import type { Shot } from "../shot";

const password = async (aws: Aws, length = 24) => (await aws.json("secrets", "GetRandomPassword", { PasswordLength: length, ExcludePunctuation: true })).RandomPassword as string;

export async function seed(aws: Aws): Promise<void> {
  const SECRETS: [name: string, about: string, value: () => Promise<string>][] = [
    ["market/orders/postgres", "The orders database's login", async () => JSON.stringify({ engine: "postgres", host: "orders-db.market.internal", port: 5432, dbname: "orders", username: "orders_api", password: await password(aws) })],
    ["market/payments/provider", "The payment provider's API key", async () => JSON.stringify({ merchant: "market-shop", apiKey: await password(aws, 32) })],
    ["market/payments/webhook", "Checks that a payment webhook is the provider's", () => password(aws, 40)],
    ["market/catalogue/search", "The search index's login", async () => JSON.stringify({ username: "catalogue", password: await password(aws) })],
    ["market/couriers/oauth-client", "How the courier app signs in", async () => JSON.stringify({ clientId: "market-couriers", clientSecret: await password(aws, 36) })],
    ["market/web/session-key", "Signs the web shop's session cookies", () => password(aws, 48)],
    ["market/email/relay", "The mail relay's login", async () => JSON.stringify({ username: "market-mail", password: await password(aws) })],
    ["market/analytics/warehouse", "The reporting warehouse's login", async () => JSON.stringify({ username: "reports", password: await password(aws) })],
  ];
  for (const [Name, Description, value] of SECRETS) {
    await aws.json("secrets", "CreateSecret", { Name, Description, SecretString: await value(), KmsKeyId: "alias/market-secrets", ClientRequestToken: crypto.randomUUID(), Tags: [{ Key: "app", Value: "market" }, { Key: "service", Value: Name.split("/")[1] }] });
  }
  // The database's password has been changed twice: the version before the current one is still readable.
  for (let i = 0; i < 2; i++) await aws.json("secrets", "PutSecretValue", { SecretId: SECRETS[0]![0], SecretString: await SECRETS[0]![2](), ClientRequestToken: crypto.randomUUID() });
}

export const shots: Shot[] = [{ file: "aws-secrets-manager", path: "/resources/secretsmanager/secrets" }];

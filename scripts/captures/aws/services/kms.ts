// KMS: the keys that seal receipts, card tokens and backups, and the one that signs the couriers' webhooks.
import type { Aws } from "../client";
import type { Shot } from "../shot";

const KEYS: { alias: string; about: string; spec?: string; usage?: string; rotate?: number; disabled?: boolean; leaving?: number }[] = [
  { alias: "market-receipts", about: "Seals receipts and invoices in S3", rotate: 365 },
  { alias: "market-payments", about: "Seals card tokens before they are stored", rotate: 90 },
  { alias: "market-customers", about: "Seals customer addresses in DynamoDB", rotate: 180 },
  { alias: "market-secrets", about: "Seals the passwords in Secrets Manager", rotate: 365 },
  { alias: "market-backups", about: "Seals the nightly backups", rotate: 365 },
  { alias: "market-courier-webhooks", about: "Signs the webhooks sent to couriers", spec: "ECC_NIST_P256", usage: "SIGN_VERIFY" },
  { alias: "market-session-tokens", about: "Signs session tokens (HMAC)", spec: "HMAC_256", usage: "GENERATE_VERIFY_MAC" },
  { alias: "market-receipts-2025", about: "Last year's receipts key, kept to read old files", disabled: true },
];

export async function seed(aws: Aws): Promise<void> {
  for (const k of KEYS) {
    const { KeyMetadata } = await aws.json("kms", "CreateKey", { Description: k.about, KeySpec: k.spec, KeyUsage: k.usage, Tags: [{ TagKey: "app", TagValue: "market" }] });
    const id = KeyMetadata.KeyId as string;
    await aws.json("kms", "CreateAlias", { AliasName: `alias/${k.alias}`, TargetKeyId: id });
    if (k.rotate) await aws.json("kms", "EnableKeyRotation", { KeyId: id, RotationPeriodInDays: k.rotate });
    if (k.disabled) await aws.json("kms", "DisableKey", { KeyId: id });
  }
  const payments = (await aws.json("kms", "DescribeKey", { KeyId: "alias/market-payments" })).KeyMetadata.KeyId;
  await aws.json("kms", "CreateGrant", { KeyId: payments, GranteePrincipal: aws.arn("iam", "role/market-functions"), Operations: ["Decrypt", "GenerateDataKey"], Name: "refund-functions" });
}

export const shots: Shot[] = [{ file: "aws-kms", path: "/resources/kms/keys" }];

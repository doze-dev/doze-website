// EventBridge Scheduler: the shop's timetable, most of it at night.
import type { Aws } from "../client";
import type { Shot } from "../shot";

export async function seed(aws: Aws): Promise<void> {
  const RoleArn = aws.arn("iam", "role/market-schedules");
  const fn = (n: string) => aws.arn("lambda", `function:${n}`);
  const queue = (n: string) => aws.arn("sqs", n);
  for (const group of ["nightly", "shop-hours"]) await aws.rest("scheduler", "POST", `/schedule-groups/${group}`, { ClientToken: crypto.randomUUID() });
  const JOBS: [name: string, group: string, when: string, about: string, target: string, input: object, off?: boolean][] = [
    ["sales-export", "nightly", "cron(30 1 * * ? *)", "Writes the day's sales to market-exports", fn("nightly-sales-export"), { report: "sales" }],
    ["stock-count", "nightly", "cron(0 2 * * ? *)", "Counts the shelves and orders what is low", fn("stock-alert"), { count: "all" }],
    ["orders-backup", "nightly", "cron(15 3 * * ? *)", "Copies the orders table to market-backups", fn("nightly-sales-export"), { report: "backup" }],
    ["clear-old-baskets", "nightly", "cron(0 4 * * ? *)", "Removes baskets nobody came back to", fn("stock-alert"), { older: "72h" }],
    ["bread-order", "nightly", "cron(45 4 ? * MON-SAT *)", "Tells the bakery how many loaves", queue("stock-updates"), { supplier: "bakery" }],
    ["open-delivery-slots", "shop-hours", "cron(0 6 * * ? *)", "Opens slots for the day after tomorrow", fn("delivery-eta"), { days: 2 }],
    ["van-routes", "shop-hours", "cron(30 7,11,15 * * ? *)", "Plans the vans three times a day", fn("delivery-eta"), { stops: 14 }],
    ["basket-reminders", "shop-hours", "rate(2 hours)", "Writes about baskets left behind", queue("address-checks"), { quiet: true }],
    ["weekly-newsletter", "shop-hours", "cron(0 9 ? * FRI *)", "What is in season this week", queue("photo-uploads"), { issue: "winter" }, true],
  ];
  for (const [name, GroupName, ScheduleExpression, Description, Arn, input, off] of JOBS) {
    await aws.rest("scheduler", "POST", `/schedules/${name}`, { ClientToken: crypto.randomUUID(), GroupName, ScheduleExpression, ScheduleExpressionTimezone: "Europe/London", Description, State: off ? "DISABLED" : "ENABLED", FlexibleTimeWindow: { Mode: "OFF" }, Target: { Arn, RoleArn, Input: JSON.stringify(input), RetryPolicy: { MaximumRetryAttempts: 3, MaximumEventAgeInSeconds: 3600 } } });
  }
}

export const shots: Shot[] = [{ file: "aws-eventbridge-scheduler", path: "/resources/scheduler/schedules" }];

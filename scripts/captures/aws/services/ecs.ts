// ECS: the shop's cluster and its task definitions. No container engine is given to the server, so nothing runs: the services are
// scaled to nothing.
import type { Aws } from "../client";
import type { Shot } from "../shot";

export async function seed(aws: Aws): Promise<void> {
  await aws.json("ecs", "CreateCluster", { clusterName: "market", tags: [{ key: "app", value: "market" }], settings: [{ name: "containerInsights", value: "enabled" }] });
  await aws.json("ecs", "CreateCluster", { clusterName: "market-nightly" });
  await aws.json("logs", "CreateLogGroup", { logGroupName: "/ecs/market" });
  const image = (name: string, tag: string) => `${aws.account}.dkr.ecr.${aws.region}.amazonaws.com/market/${name}:${tag}`;
  const log = (prefix: string) => ({ logDriver: "awslogs", options: { "awslogs-group": "/ecs/market", "awslogs-region": aws.region, "awslogs-stream-prefix": prefix } });
  const DEFS: [family: string, tag: string, port: number, cpu: string, memory: string, env: Record<string, string>, revisions: number][] = [
    ["web", "2.16.0", 8080, "512", "1024", { NODE_ENV: "production", ORDERS_URL: "http://orders.market.internal:8081", BASKET_HOURS: "72" }, 5],
    ["orders", "1.33.0", 8081, "512", "1024", { ORDERS_TABLE: "orders", ORDER_EVENTS: "order-events", SLOT_HOLD: "15m" }, 3],
    ["packing", "0.9.5", 8082, "256", "512", { QUEUE: "packing", BENCHES: "4" }, 2],
    ["couriers", "1.7.2", 8083, "256", "512", { QUEUE: "deliveries" }, 1],
    ["payments", "3.2.1", 8084, "256", "512", { PROVIDER: "live" }, 2],
  ];
  for (const [family, tag, containerPort, cpu, memory, env, revisions] of DEFS) {
    for (let i = 0; i < revisions; i++) {
      await aws.json("ecs", "RegisterTaskDefinition", {
        family: `market-${family}`, networkMode: "awsvpc", requiresCompatibilities: ["FARGATE"], cpu, memory, taskRoleArn: aws.arn("iam", "role/market-tasks"), executionRoleArn: aws.arn("iam", "role/market-tasks"), runtimePlatform: { cpuArchitecture: "ARM64", operatingSystemFamily: "LINUX" },
        containerDefinitions: [
          { name: family, image: image(family, tag), essential: true, memory: Number(memory) - 128, portMappings: [{ containerPort }], environment: Object.entries(env).map(([name, value]) => ({ name, value })), healthCheck: { command: ["CMD-SHELL", `wget -qO- http://localhost:${containerPort}/health || exit 1`], interval: 10, retries: 3 }, logConfiguration: log(family) },
          { name: "log-router", image: image("base-node", "22-slim"), essential: false, memory: 64, logConfiguration: log("router") },
        ],
        tags: [{ key: "app", value: "market" }],
      });
    }
    await aws.json("ecs", "CreateService", { cluster: "market", serviceName: family, taskDefinition: `market-${family}`, desiredCount: 0, launchType: "FARGATE", networkConfiguration: { awsvpcConfiguration: { subnets: ["subnet-0a1b2c3d"], assignPublicIp: "DISABLED" } } });
  }
}

export const shots: Shot[] = [
  { file: "aws-ecs", path: `/resources/ecs/definitions/${encodeURIComponent("market-web:5")}` },
];

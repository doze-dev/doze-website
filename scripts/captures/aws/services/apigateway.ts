// API Gateway: the shop's public REST API, the couriers' HTTP API, and a WebSocket API for following a delivery.
import type { Aws } from "../client";
import type { Shot } from "../shot";

const call = (aws: Aws, method: string, path: string, input?: object) => aws.rest("apigateway", method, path, input);
const uri = (aws: Aws, fn: string) => `arn:aws:apigateway:${aws.region}:lambda:path/2015-03-31/functions/${aws.arn("lambda", `function:${fn}`)}/invocations`;

export async function seed(aws: Aws): Promise<void> {
  const allow = (fn: string) => aws.rest("lambda", "POST", `/2015-03-31/functions/${fn}/policy`, { StatementId: "api-gateway", Action: "lambda:InvokeFunction", Principal: "apigateway.amazonaws.com" });
  for (const fn of ["storefront-api", "delivery-eta"]) await allow(fn);
  await aws.json("logs", "CreateLogGroup", { logGroupName: "/aws/apigateway/market-storefront" });

  // REST: market-storefront.
  const api = await call(aws, "POST", "/restapis", { name: "market-storefront", description: "The shop's public API: products, baskets, orders", endpointConfiguration: { types: ["REGIONAL"] }, tags: { app: "market" } });
  const base = `/restapis/${api.id}`;
  const at: Record<string, string> = { "": api.rootResourceId };
  for (const path of ["products", "products/{sku}", "search", "basket", "basket/items", "orders", "orders/{orderId}", "orders/{orderId}/refund", "slots"]) {
    const parts = path.split("/");
    at[path] = (await call(aws, "POST", `${base}/resources/${at[parts.slice(0, -1).join("/")]}`, { pathPart: parts.at(-1) })).id;
  }
  const authorizer = await call(aws, "POST", `${base}/authorizers`, { name: "signed-in-customer", type: "TOKEN", authorizerUri: uri(aws, "storefront-api"), identitySource: "method.request.header.Authorization", authorizerResultTtlInSeconds: 300 });
  const METHODS: [path: string, method: string, name: string, signedIn?: boolean][] = [["products", "GET", "ListProducts"], ["products/{sku}", "GET", "GetProduct"], ["search", "GET", "Search"], ["basket", "GET", "GetBasket"], ["basket/items", "POST", "AddToBasket"], ["basket/items", "DELETE", "EmptyBasket"], ["orders", "GET", "ListOrders", true], ["orders", "POST", "PlaceOrder", true], ["orders/{orderId}", "GET", "GetOrder", true], ["orders/{orderId}/refund", "POST", "AskForRefund", true], ["slots", "GET", "ListSlots"]];
  for (const [path, method, operationName, signedIn] of METHODS) {
    const on = `${base}/resources/${at[path]}/methods/${method}`;
    await call(aws, "PUT", on, { authorizationType: signedIn ? "CUSTOM" : "NONE", ...(signedIn ? { authorizerId: authorizer.id } : {}), operationName, ...(path === "products/{sku}" ? { requestParameters: { "method.request.path.sku": true } } : {}) });
    await call(aws, "PUT", `${on}/integration`, { type: "AWS_PROXY", httpMethod: "POST", uri: uri(aws, "storefront-api") });
    await call(aws, "PUT", `${on}/responses/200`, { responseModels: { "application/json": "Empty" } });
  }
  await call(aws, "POST", `${base}/deployments`, { stageName: "live", stageDescription: "What customers use", description: "Refunds", variables: { currency: "GBP" } });
  await call(aws, "POST", `${base}/deployments`, { stageName: "next", stageDescription: "The next release", description: "Search by aisle" });
  const plan = await call(aws, "POST", "/usageplans", { name: "partner-shops", description: "Shops that sell through ours", throttle: { rateLimit: 50, burstLimit: 100 }, quota: { limit: 20000, period: "DAY" }, apiStages: [{ apiId: api.id, stage: "live" }] });
  for (const name of ["corner-bakery", "greenfield-farm-shop", "quayside-cafe"]) {
    const key = await call(aws, "POST", "/apikeys", { name, enabled: true });
    await call(aws, "POST", `/usageplans/${plan.id}/keys`, { keyId: key.id, keyType: "API_KEY" });
  }

  // HTTP: market-couriers.
  const http = (await call(aws, "POST", "/v2/apis", { name: "market-couriers", protocolType: "HTTP", description: "What the vans' phones call", corsConfiguration: { allowOrigins: ["https://couriers.example.com"], allowMethods: ["GET", "POST"], allowHeaders: ["authorization"] }, tags: { app: "market" } })).apiId;
  const eta = (await call(aws, "POST", `/v2/apis/${http}/integrations`, { integrationType: "AWS_PROXY", integrationUri: aws.arn("lambda", "function:delivery-eta"), payloadFormatVersion: "2.0", description: "Arrival times" })).integrationId;
  const shop = (await call(aws, "POST", `/v2/apis/${http}/integrations`, { integrationType: "AWS_PROXY", integrationUri: aws.arn("lambda", "function:storefront-api"), payloadFormatVersion: "2.0", description: "Products and orders" })).integrationId;
  for (const [routeKey, target] of [["GET /routes/today", eta], ["GET /routes/{van}", eta], ["GET /deliveries/{orderId}", shop], ["POST /deliveries/{orderId}/arrived", eta], ["POST /deliveries/{orderId}/photo", shop], ["POST /vans/{van}/position", eta], ["GET /slots/{day}", shop]] as const) await call(aws, "POST", `/v2/apis/${http}/routes`, { routeKey, target: `integrations/${target}` });
  await call(aws, "POST", `/v2/apis/${http}/stages`, { stageName: "$default", autoDeploy: true, description: "Every van" });

  // WebSocket: market-tracking.
  const ws = (await call(aws, "POST", "/v2/apis", { name: "market-tracking", protocolType: "WEBSOCKET", routeSelectionExpression: "$request.body.action", description: "Customers follow their van" })).apiId;
  const track = (await call(aws, "POST", `/v2/apis/${ws}/integrations`, { integrationType: "AWS_PROXY", integrationUri: uri(aws, "delivery-eta"), integrationMethod: "POST" })).integrationId;
  for (const routeKey of ["$connect", "$disconnect", "$default", "follow"]) await call(aws, "POST", `/v2/apis/${ws}/routes`, { routeKey, target: `integrations/${track}` });
}

const ids = async (aws: Aws) => {
  const rest = (await call(aws, "GET", "/restapis")) as { item?: { id: string; name: string }[] };
  const http = (await call(aws, "GET", "/v2/apis")) as { items: { apiId: string; name: string }[] };
  const id = rest.item!.find((a) => a.name === "market-storefront")!.id;
  const paths = (await call(aws, "GET", `/restapis/${id}/resources?limit=100`)) as { item: { id: string; path: string }[] };
  return { rest: id, product: paths.item.find((r) => r.path === "/products/{sku}")!.id, http: http.items.find((a) => a.name === "market-couriers")!.apiId };
};

let id: string | undefined;
/** A customer's requests to the deployed API. */
export async function run(aws: Aws, n: number): Promise<void> {
  id ??= (await ids(aws)).rest;
  await aws.raw(`/_aws/execute-api/${id}/live/products/${["FV-TOM-V", "BK-SOU-1", "DR-COF-1"][n % 3]}`, { headers: { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1" } });
}

export const shots: Shot[] = [
  { file: "aws-api-gateway", path: async (aws) => `/resources/apigateway/restapis/${(await ids(aws)).rest}` },
  { file: "aws-api-gateway-2", path: async (aws) => { const { rest, product } = await ids(aws); return `/resources/apigateway/restapis/${rest}?do=method&key=${product}&sel=GET`; } },
  { file: "aws-api-gateway-v2", path: async (aws) => `/resources/apigateway/apis/${(await ids(aws)).http}` },
];

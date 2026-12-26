// Every page's HTML passes through the highlighter (src/lib/highlight.ts) as it is rendered, in dev and in the build.
import { defineMiddleware } from "astro:middleware";
import { highlight } from "./lib/highlight";

export const onRequest = defineMiddleware(async (_ctx, next) => {
  const res = await next();
  if (!res.headers.get("content-type")?.includes("text/html")) return res;
  return new Response(highlight(await res.text()), { status: res.status, headers: res.headers });
});

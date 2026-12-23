// @ts-ignore generated at build time
import { default as handler } from "./.open-next/worker.js";

export default {
  fetch: handler.fetch,

  async scheduled(_event: unknown, env: Record<string, string>, ctx: unknown) {
    const cronSecret = env.CRON_SECRET?.trim();
    if (!cronSecret) {
      console.error("CRON_SECRET is not set; skipping price-snapshots cron");
      return;
    }
    const req = new Request("https://propertyspothomes.com/api/cron/price-snapshots", {
      headers: { authorization: `Bearer ${cronSecret}` },
    });
    const res = await handler.fetch(req, env, ctx);
    if (!res.ok) {
      console.error("price-snapshots cron failed", res.status, await res.text());
    }
  },
};

// Re-export OpenNext Durable Objects required for ISR queue and tag cache
// @ts-ignore generated at build time
export { DOQueueHandler, DOShardedTagCache } from "./.open-next/worker.js";

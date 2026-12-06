export function getRedisConfig(): { url: string; token: string } | null {
  const url =
    process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

export function isRedisConfigured(): boolean {
  return getRedisConfig() !== null;
}

export async function redisCommandStrict<T = unknown>(
  args: Array<string | number>
): Promise<{ ok: boolean; result: T | null; error?: string }> {
  const cfg = getRedisConfig();
  if (!cfg) return { ok: false, result: null, error: "Redis not configured" };
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      return { ok: false, result: null, error: `HTTP ${res.status}` };
    }
    const data = (await res.json()) as { result?: T; error?: string };
    if (data && typeof data === "object" && data.error) {
      return { ok: false, result: null, error: data.error };
    }
    return { ok: true, result: data.result ?? null };
  } catch (err) {
    return {
      ok: false,
      result: null,
      error: err instanceof Error ? err.message : "Redis request failed",
    };
  }
}

export async function redisCommand<T = unknown>(
  args: Array<string | number>
): Promise<T | null> {
  const res = await redisCommandStrict<T>(args);
  return res.ok ? res.result : null;
}

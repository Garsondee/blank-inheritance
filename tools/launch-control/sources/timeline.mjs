// The Timeline server (npm run timeline, port 4193): is it running, and what has she open on it? Never throws.
import http from "node:http";

export const TIMELINE_PORT = 4193;

export function askTimeline(path, { port = TIMELINE_PORT, method = "GET", body = null, timeoutMs = 700 } = {}) {
  return new Promise((resolve) => {
    const data = body ? JSON.stringify(body) : null;
    const req = http.request(
      { host: "127.0.0.1", port, path, method, headers: { host: `localhost:${port}`, ...(data ? { "content-type": "application/json", "content-length": Buffer.byteLength(data) } : {}) } },
      (res) => {
        let text = "";
        res.on("data", (d) => { text += d; });
        res.on("end", () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(text) });
          } catch {
            resolve({ status: res.statusCode, body: text });
          }
        });
      },
    );
    req.on("error", () => resolve(null));
    req.setTimeout(timeoutMs, () => req.destroy());
    req.end(data);
  });
}

/** { running, pages, viewing: { id, at } | null }. */
export async function readTimeline(opts = {}) {
  const r = await askTimeline("/api/focus", opts);
  if (!r || r.status !== 200 || typeof r.body !== "object") return { running: false, pages: 0, viewing: null };
  return { running: true, pages: r.body.pages ?? 0, viewing: r.body.viewing ?? null, port: opts.port ?? TIMELINE_PORT };
}

/** Put an item in front of her on every open timeline page. */
export async function pointTimeline(id, note = "", opts = {}) {
  const r = await askTimeline("/api/point", { ...opts, method: "POST", body: { id, note }, timeoutMs: 1500 });
  return r && r.status === 200 && r.body?.ok ? { ok: true, pages: r.body.pages } : { ok: false, pages: 0 };
}

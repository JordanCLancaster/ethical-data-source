// Small guards every request goes through (security review, 26 Dec 2026).

/** The address a rate limit counts by. One home or phone gets a whole /64 of IPv6 addresses, so counting single
 *  addresses would let one person start over with a new one each time. IPv4 is counted as it is. */
export function clientKey(req: Request): string {
  const ip = (req.headers.get("cf-connecting-ip") ?? "").toLowerCase();
  if (!ip.includes(":")) return ip || "unknown";
  const [head, tail] = ip.split("::");
  const left = head ? head.split(":") : [], right = tail ? tail.split(":") : [];
  const full = tail === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return `${full.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

export const MAX_BODY = 256_000; // the longest honest form is under half of this
/** The same request if its body is a sane size, or null if it's too big. A body with no stated length is counted as it is read. */
export async function capBody(req: Request, max = MAX_BODY): Promise<Request | null> {
  const stated = req.headers.get("content-length");
  if (stated !== null) return Number(stated) <= max ? req : null;
  if (!req.body) return req;
  const parts: Uint8Array[] = []; let size = 0;
  const reader = req.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) { await reader.cancel(); return null; }
    parts.push(value);
  }
  return new Request(req.url, { method: req.method, headers: req.headers, body: new Blob(parts) });
}

/** decodeURIComponent, but a broken address is a page we don't have (null), not a crash. */
export function decodePath(s: string): string | null {
  try { return decodeURIComponent(s); } catch { return null; }
}

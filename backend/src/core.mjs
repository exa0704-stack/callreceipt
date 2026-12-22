// CallReceipt backend core: share links + seal chain.
// Dependency-free so tests can run locally with a fake store.
// handler.mjs adapts this to DynamoDB; the AWS SDK lives only there.
//
// Seal chain design (P1, 2026-12-22 redesign):
// - One table, partition key pk. Share items: pk=SHARE#<id>, ttl 30 days.
//   Seal items: pk=SEAL#<sha256 hex>, ttl 400 days (same ttl attribute).
// - A seal stores ONLY hash, prev, sealedAt, sealId, ttl. No content, no IP.
// - sealId is "seal_" + hash, so prev links resolve without a secondary
//   index: prev is the previous seal's id (or its bare hash, normalized).
// - First seal wins: re-sealing the same hash returns the original record.
// - A seal proves this hash existed by sealedAt (server time). It does not
//   prove who wrote the receipt, that a call happened, or that the content
//   is true. Public wording must not claim more than that.
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";

export const MAX_SHARE_BODY = 16 * 1024;
export const MAX_SEAL_BODY = 1024;
export const SHARE_DAYS = 30;
export const SEAL_DAYS = 400;
export const MAX_CHAIN = 50;

const json = (s, b) => ({
  statusCode: s,
  headers: { "content-type": "application/json", "cache-control": "no-store" },
  body: JSON.stringify(b),
});
const str = (v, n) => (typeof v === "string" ? v.replace(/[\r\n]+/g, " ").slice(0, n) : null);
const mask = (v, n) => {
  const t = str(v, n);
  return t
    ? t.replace(/01[016789][-\s]?\d{3,4}[-\s]?\d{4}/g, "***").replace(/([가-힣]{2,4})(\s*고객님)/g, "***$2")
    : t;
};

// Whitelist + truncate: only receipt fields, no transcript/audio/PII beyond quotes user shares
export function sanitize(r) {
  if (!r || typeof r !== "object") return null;
  const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : null);
  const idx = (v) => (Number.isInteger(v) && v >= 1 && v <= 20 ? v : null);
  const req = (q) =>
    q && { what: str(q.what, 80), wantedBy: date(q.wantedBy), quote: mask(q.quote, 300), source: str(q.source, 20), callDate: date(q.callDate), callIndex: idx(q.callIndex) };
  const prom = (p) =>
    p && { what: str(p.what, 80), due: date(p.due), dueFrom: date(p.dueFrom), conditional: !!p.conditional, status: str(p.status, 20), quote: mask(p.quote, 300), source: str(p.source, 20), note: str(p.note, 40), callDate: date(p.callDate), callIndex: idx(p.callIndex) };
  const arr = (a, f, n = 10) => (Array.isArray(a) ? a.slice(0, n).map(f).filter(Boolean) : []);
  let calls = [];
  if (Array.isArray(r.calls)) {
    calls = r.calls
      .slice(0, 5)
      .map(
        (c, i) =>
          c &&
          date(c.callDate || c.date) && {
            id: str(c.id, 20) || "c" + (i + 1),
            date: date(c.date || c.callDate),
            callDate: date(c.callDate || c.date),
            time: str(c.time, 10),
            sources: arr(c.sources, (x) => str(x, 20), 5),
            requests: arr(c.requests, req),
            promises: arr(c.promises, prom),
            caseNumber: str(c.caseNumber, 40),
            refusals: arr(c.refusals, (x) => x && { quote: mask(x.quote, 300) }),
            quotes: arr(c.quotes, (q) => mask(q, 300), 5),
          }
      )
      .filter(Boolean);
  }
  const callDate = date(r.callDate) || calls[0]?.callDate;
  if (!callDate) return null;
  let requests = arr(r.requests, req, 20),
    promises = arr(r.promises, prom, 20);
  if (!promises.length && calls.length)
    promises = calls.flatMap((c, i) => c.promises.map((p) => ({ ...p, callDate: p.callDate || c.callDate, callIndex: p.callIndex || i + 1 })));
  if (!requests.length && calls.length) requests = calls.flatMap((c) => c.requests);
  const flags = arr(r.flags, (f) => str(f, 40), 20);
  const out = {
    v: r.v === 2 ? 2 : 1,
    company: str(r.company, 80),
    status: r.status === "resolved" ? "resolved" : "open",
    callDate,
    caseNumber: str(r.caseNumber, 40) || calls.find((c) => c.caseNumber)?.caseNumber || null,
    requests,
    promises,
    flags,
    ...(calls.length ? { calls } : {}),
  };
  return JSON.stringify(out).length <= MAX_SHARE_BODY ? out : null;
}

const HASH_RE = /^[0-9a-f]{64}$/;
// Accepts a bare 64-hex hash or a sealId ("seal_" + hash). Returns hash or null.
export function normalizeHash(v) {
  if (typeof v !== "string") return null;
  const h = (v.startsWith("seal_") ? v.slice(5) : v).toLowerCase();
  return HASH_RE.test(h) ? h : null;
}
export const sealIdOf = (hash) => `seal_${hash}`;

// Validate a POST /seal body. Unknown fields are rejected so receipt
// content can never be smuggled into seal storage.
export function validateSealBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "invalid_seal" };
  for (const k of Object.keys(body)) if (!["hash", "prev", "v"].includes(k)) return { error: "invalid_seal" };
  if (body.v !== 1) return { error: "invalid_seal" };
  const hash = normalizeHash(body.hash);
  if (!hash) return { error: "invalid_hash" };
  let prev = null;
  if (body.prev !== null && body.prev !== undefined) {
    prev = normalizeHash(body.prev);
    if (!prev || prev === hash) return { error: "invalid_prev" };
  }
  return { hash, prev };
}

const sealView = (item) => ({
  sealId: item.sealId,
  hash: item.hash,
  prev: item.prev ? sealIdOf(item.prev) : null,
  sealedAt: item.sealedAt,
});

export const hashDeleteToken=(t)=>createHash("sha256").update(String(t)).digest("hex");
function tokenOk(token,hash){if(typeof token!=="string"||!/^[A-Za-z0-9_-]{32,128}$/.test(token)||typeof hash!=="string")return false;const a=Buffer.from(hashDeleteToken(token)),b=Buffer.from(hash);return a.length===b.length&&timingSafeEqual(a,b);}
// store: { get(pk), putIfAbsent(item), delete(pk),
//          false if pk already exists }
// Items are plain objects; handler.mjs maps them to DynamoDB attributes.
export function createHandler({ store, now = () => Date.now() }) {
  const rawBody = (event) =>
    event.body ? (event.isBase64Encoded ? Buffer.from(event.body, "base64").toString("utf8") : event.body) : "";

  async function getSeal(hash) {
    const item = await store.get(`SEAL#${hash}`);
    if (!item || Number(item.ttl) < now() / 1000) return null;
    return item;
  }

  return async (event) => {
    const method = event.requestContext?.http?.method;
    const path = (event.rawPath || "/").replace(/\/+$/, "") || "/";
    try {
      const shareMatch = path.match(/^\/share\/([A-Za-z0-9_-]{16,64})$/);
      if (method === "GET" && shareMatch) {
        const item = await store.get(`SHARE#${shareMatch[1]}`);
        if (!item || Number(item.ttl) < now() / 1000) return json(404, { error: "not_found" });
        return json(200, { receipt: JSON.parse(item.data), createdAt: item.createdAt, expiresAt: Number(item.ttl) });
      }
      if (method === "POST" && path === "/share") {
        const raw = rawBody(event);
        if (Buffer.byteLength(raw, "utf8") > MAX_SHARE_BODY) return json(413, { error: "too_large" });
        let body;
        try {
          body = JSON.parse(raw);
        } catch {
          return json(400, { error: "bad_json" });
        }
        const receipt = sanitize(body.receipt ?? body);
        if (!receipt) return json(400, { error: "invalid_receipt" });
        const id = randomBytes(18).toString("base64url");
        const deleteToken = randomBytes(32).toString("base64url");
        const ttl = Math.floor(now() / 1000) + SHARE_DAYS * 86400;
        const written = await store.putIfAbsent({ pk: `SHARE#${id}`, data: JSON.stringify(receipt), createdAt: new Date(now()).toISOString(), ttl, deleteTokenHash: hashDeleteToken(deleteToken) });
        if (!written) return json(500, { error: "internal" });
        // deleteToken is returned once; only its SHA-256 hash is stored.
        return json(201, { shareId: id, expiresAt: ttl, deleteToken });
      }
      if (method === "DELETE" && shareMatch) {
        const headers = event.headers || {};
        const auth = headers.authorization || headers.Authorization || "";
        const token = headers["x-delete-token"] || headers["X-Delete-Token"] || (auth.startsWith("Bearer ") ? auth.slice(7) : "");
        const item = await store.get(`SHARE#${shareMatch[1]}`);
        // Same 404 for missing, expired, legacy (no token hash), wrong token:
        // do not reveal whether a share exists to a non-owner.
        if (!item || Number(item.ttl) < now() / 1000 || !tokenOk(token, item.deleteTokenHash)) return json(404, { error: "not_found" });
        await store.delete(item.pk);
        return json(200, { deleted: true });
      }
      if (method === "POST" && path === "/seal") {
        const raw = rawBody(event);
        if (Buffer.byteLength(raw, "utf8") > MAX_SEAL_BODY) return json(413, { error: "too_large" });
        let body;
        try {
          body = JSON.parse(raw);
        } catch {
          return json(400, { error: "bad_json" });
        }
        const v = validateSealBody(body);
        if (v.error) return json(400, { error: v.error });
        const ttl = Math.floor(now() / 1000) + SEAL_DAYS * 86400;
        const item = {
          pk: `SEAL#${v.hash}`,
          sealId: sealIdOf(v.hash),
          hash: v.hash,
          prev: v.prev,
          sealedAt: new Date(now()).toISOString(),
          ttl,
        };
        const written = await store.putIfAbsent(item);
        if (written) return json(201, sealView(item));
        // First seal wins: return the original record unchanged.
        const existing = await getSeal(v.hash);
        if (!existing) return json(500, { error: "internal" });
        return json(200, sealView(existing));
      }
      const sealMatch = path.match(/^\/seal\/([^/]+)$/);
      if (method === "GET" && sealMatch) {
        const hash = normalizeHash(decodeURIComponent(sealMatch[1]));
        if (!hash) return json(400, { error: "invalid_hash" });
        const first = await getSeal(hash);
        if (!first) return json(404, { error: "not_found" });
        const chain = [sealView(first)];
        const seen = new Set([hash]);
        let cur = first;
        let chainComplete = true;
        while (cur.prev) {
          if (seen.has(cur.prev) || chain.length >= MAX_CHAIN) {
            chainComplete = false;
            break;
          }
          seen.add(cur.prev);
          const prevItem = await getSeal(cur.prev);
          if (!prevItem) {
            chainComplete = false;
            break;
          }
          chain.push(sealView(prevItem));
          cur = prevItem;
        }
        return json(200, { seal: chain[0], chain, chainComplete });
      }
      return json(404, { error: "no_route" });
    } catch (e) {
      console.error(e);
      return json(500, { error: "internal" });
    }
  };
}

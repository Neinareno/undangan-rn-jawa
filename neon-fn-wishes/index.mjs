/**
 * Pesan suara undangan Ratna & Nuryadi.
 * Terpisah dari API foto photobooth. Secrets stay in the Function env (DATABASE_URL).
 * Public surface: GET list, GET audio, POST insert (size + MIME limited),
 * PIN-protected delete.
 */
import { neon } from "@neondatabase/serverless";

const MAX_BYTES = 2 * 1024 * 1024;
const LIST_LIMIT = 120;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ALLOWED = new Set(["audio/webm", "audio/mp4", "audio/mpeg", "audio/ogg", "audio/wav", "audio/aac"]);
const hits = new Map();

function sql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL missing");
  return neon(url);
}

function cors(req, extra = {}) {
  const origin = req.headers.get("origin") || "*";
  return {
    "access-control-allow-origin": origin === "null" ? "*" : origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "access-control-max-age": "86400",
    vary: "Origin",
    ...extra,
  };
}

function json(req, body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...cors(req),
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extra,
    },
  });
}

function pathname(req) {
  try {
    return new URL(req.url).pathname.replace(/\/+$/, "") || "/";
  } catch {
    return "/";
  }
}

function baseOrigin(req) {
  const host = req.headers.get("host") || req.headers.get("x-forwarded-host");
  if (host) {
    const proto = (req.headers.get("x-forwarded-proto") || "https").split(",")[0].trim();
    return `${proto}://${host.split(",")[0].trim()}`;
  }
  const bid = process.env.NEON_BRANCH_ID;
  const suf = process.env.NEON_FUNCTION_HOST_SUFFIX;
  if (bid && suf) return `https://${bid}-wishes${suf}`;
  return new URL(req.url).origin;
}

function clientIp(req) {
  const xf = req.headers.get("x-forwarded-for") || req.headers.get("cf-connecting-ip") || "";
  return xf.split(",")[0].trim() || "unknown";
}

function rateLimit(req, key, max, windowMs) {
  const id = key + ":" + clientIp(req);
  const now = Date.now();
  const arr = (hits.get(id) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) return false;
  arr.push(now);
  hits.set(id, arr);
  if (hits.size > 4000) {
    for (const [k, v] of hits) {
      if (!v.length || now - v[v.length - 1] > windowMs) hits.delete(k);
    }
  }
  return true;
}

function sniff(buf) {
  if (buf.length >= 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    return "audio/webm";
  }
  if (
    buf.length >= 12 &&
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x41 && buf[10] === 0x56 && buf[11] === 0x45
  ) {
    return "audio/wav";
  }
  if (buf.length >= 4 && buf[0] === 0x4f && buf[1] === 0x67 && buf[2] === 0x67 && buf[3] === 0x53) {
    return "audio/ogg";
  }
  if (buf.length >= 12 && buf[4] === 0x66 && buf[5] === 0x74 && buf[6] === 0x79 && buf[7] === 0x70) {
    return "audio/mp4";
  }
  if (buf.length >= 3 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) {
    return "audio/mpeg";
  }
  // MPEG / AAC ADTS frame sync
  if (buf.length >= 2 && buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) {
    const layer = (buf[1] >> 1) & 0x3;
    if (layer === 0) return "audio/aac";
    return "audio/mpeg";
  }
  return null;
}

function extFor(ct) {
  return ({
    "audio/webm": "webm",
    "audio/mp4": "m4a",
    "audio/mpeg": "mp3",
    "audio/ogg": "ogg",
    "audio/wav": "wav",
    "audio/aac": "aac",
  })[ct] || "bin";
}

function decodeBytes(bytes) {
  if (bytes instanceof Uint8Array) return bytes;
  if (typeof bytes === "string") {
    if (bytes.startsWith("\\x") || /^[0-9a-f]+$/i.test(bytes)) {
      const hex = bytes.startsWith("\\x") ? bytes.slice(2) : bytes;
      const out = new Uint8Array(hex.length / 2);
      for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
      return out;
    }
    return Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0));
  }
  if (bytes && bytes.type === "Buffer" && Array.isArray(bytes.data)) return new Uint8Array(bytes.data);
  return new Uint8Array(bytes);
}

function toHex(buf) {
  let hex = "";
  const chunk = 16 * 1024;
  for (let i = 0; i < buf.length; i += chunk) {
    const end = Math.min(buf.length, i + chunk);
    for (let j = i; j < end; j++) hex += buf[j].toString(16).padStart(2, "0");
  }
  return hex;
}

function cleanName(s) {
  return String(s || "").replace(/[\u0000-\u001F\u007F<>]/g, "").trim().slice(0, 80);
}
function cleanText(s) {
  return String(s || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, 500);
}

async function listWishes(req) {
  if (!rateLimit(req, "list", 90, 60_000)) {
    return json(req, { ok: false, error: "rate_limited" }, 429);
  }
  const u = new URL(req.url);
  const limit = Math.min(LIST_LIMIT, Math.max(1, parseInt(u.searchParams.get("limit") || "80", 10) || 80));
  const origin = baseOrigin(req);
  const rows = await sql()`
    select id, created_at, name, text, content_type, byte_size
    from public.voice_wishes
    order by created_at desc
    limit ${limit}
  `;
  const items = rows.map((r) => ({
    id: r.id,
    ts: r.created_at ? new Date(r.created_at).getTime() : 0,
    created_at: r.created_at,
    nama: r.name,
    name: r.name,
    pesan: r.text || "",
    text: r.text || "",
    content_type: r.content_type,
    byte_size: r.byte_size,
    audio_url: `${origin}/w/${r.id}.${extFor(r.content_type)}`,
  }));
  return json(req, { ok: true, items });
}

async function getAudio(req, id) {
  if (!rateLimit(req, "get", 180, 60_000)) {
    return json(req, { ok: false, error: "rate_limited" }, 429);
  }
  const rows = await sql()`
    select content_type, audio_data
    from public.voice_wishes
    where id = ${id}
    limit 1
  `;
  if (!rows.length) return json(req, { ok: false, error: "not_found" }, 404);
  const row = rows[0];
  const bytes = decodeBytes(row.audio_data);
  const ct = ALLOWED.has(row.content_type) ? row.content_type : "application/octet-stream";
  return new Response(bytes, {
    status: 200,
    headers: {
      ...cors(req),
      "content-type": ct,
      "cache-control": "public, max-age=31536000, immutable",
      "content-disposition": `inline; filename="ucapan-${id}.${extFor(ct)}"`,
      "accept-ranges": "none",
    },
  });
}

async function uploadWish(req) {
  if (!rateLimit(req, "up", 8, 10 * 60_000)) {
    return json(req, { ok: false, error: "rate_limited" }, 429);
  }
  const ct = (req.headers.get("content-type") || "").toLowerCase();
  if (!ct.includes("multipart/form-data")) {
    return json(req, { ok: false, error: "expected_multipart" }, 400);
  }
  let form;
  try {
    form = await req.formData();
  } catch {
    return json(req, { ok: false, error: "bad_form" }, 400);
  }
  const file = form.get("file") || form.get("audio") || form.get("voice");
  if (!file || typeof file.arrayBuffer !== "function") {
    return json(req, { ok: false, error: "missing_file" }, 400);
  }
  if (file.size > MAX_BYTES) return json(req, { ok: false, error: "too_large" }, 413);
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf.byteLength < 64) return json(req, { ok: false, error: "too_small" }, 400);
  if (buf.byteLength > MAX_BYTES) return json(req, { ok: false, error: "too_large" }, 413);

  const kind = sniff(buf);
  if (!kind || !ALLOWED.has(kind)) {
    return json(req, { ok: false, error: "unsupported_type" }, 400);
  }
  const name = cleanName(form.get("nama") || form.get("name"));
  if (!name) return json(req, { ok: false, error: "missing_name" }, 400);
  const text = cleanText(form.get("pesan") || form.get("text") || "");
  const id = crypto.randomUUID();
  const hex = toHex(buf);
  const origin = baseOrigin(req);
  try {
    const rows = await sql()`
      insert into public.voice_wishes (id, name, text, content_type, byte_size, audio_data)
      values (${id}::uuid, ${name}, ${text}, ${kind}, ${buf.byteLength}, decode(${hex}, 'hex'))
      returning id, created_at, name, text, content_type, byte_size
    `;
    const r = rows[0];
    return json(req, {
      ok: true,
      item: {
        id: r.id,
        ts: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
        created_at: r.created_at,
        nama: r.name,
        name: r.name,
        pesan: r.text || "",
        text: r.text || "",
        content_type: r.content_type,
        byte_size: r.byte_size,
        audio_url: `${origin}/w/${r.id}.${extFor(r.content_type)}`,
      },
    }, 201);
  } catch (e) {
    console.error("upload failed", String(e && e.message || e));
    return json(req, { ok: false, error: "server_error" }, 500);
  }
}

async function deleteWishes(req) {
  if (!rateLimit(req, "pin", 20, 10 * 60_000)) {
    return json(req, { ok: false, error: "too_many_attempts" }, 429);
  }
  const body = await req.json().catch(() => ({}));
  const pin = String(body.pin || body.p_pin || "");
  const ids = Array.isArray(body.ids || body.p_ids) ? (body.ids || body.p_ids) : [];
  const clean = ids.map(String).filter((x) => UUID_RE.test(x));
  const rows = await sql()`select public.delete_voice_wishes(${clean}::uuid[], ${pin}) as result`;
  const result = rows[0]?.result || { ok: false, error: "invalid_pin" };
  return json(req, result, result.ok ? 200 : result.error === "too_many_attempts" ? 429 : 401);
}

export default {
  async fetch(req) {
    try {
      if (req.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: cors(req) });
      }
      const p = pathname(req);
      if (req.method === "GET" && (p === "/" || p === "/health")) {
        return json(req, { ok: true, service: "undangan-rn-jawa-wishes" });
      }
      if (req.method === "GET" && (p === "/wishes" || p === "/wishes/")) {
        return await listWishes(req);
      }
      if (req.method === "GET" && (p.startsWith("/w/") || /^\/wishes\/[^/]+$/.test(p))) {
        const m = p.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
        if (!m) return json(req, { ok: false, error: "not_found" }, 404);
        return await getAudio(req, m[1].toLowerCase());
      }
      if (req.method === "POST" && (p === "/wishes" || p === "/wishes/")) {
        return await uploadWish(req);
      }
      if (req.method === "POST" && (p === "/delete-wishes" || p === "/delete_wishes")) {
        return await deleteWishes(req);
      }
      return json(req, { ok: false, error: "not_found" }, 404);
    } catch (e) {
      console.error("handler error", e);
      return json(req, { ok: false, error: "server_error" }, 500);
    }
  },
};

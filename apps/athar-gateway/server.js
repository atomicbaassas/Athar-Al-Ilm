/**
 * Athar Al 'Ilm sources gateway.
 * Proxies QuranEnc, HadeethEnc, IslamHouse, fawazahmed0/quran-api (CDN),
 * Quran.com Content API (timing metadata + Salafi tafsir text only),
 * and UmmahAPI hadith kutub (allowlisted collections only).
 * No HTML scrape; JSON only.
 * Keys: Admin → Integrations (via ATHAR_KEYS_URL) preferred; env fallback.
 * Upstream base URLs can be overridden by env (tests point them at local stubs).
 * shortcut: only the surah list is kept in memory — add Redis when traffic warrants it.
 */
import http from "node:http";
import { URL } from "node:url";

const PORT = Number(process.env.ATHAR_GATEWAY_PORT || 9091);
const HOST = process.env.ATHAR_GATEWAY_HOST || "127.0.0.1";
const TIMEOUT_MS = Number(process.env.ATHAR_FETCH_TIMEOUT_MS || 20000);
const KEYS_URL = (process.env.ATHAR_KEYS_URL || "").trim();
const INTERNAL_TOKEN = (process.env.ATHAR_INTERNAL_TOKEN || "").trim();
const KEYS_TTL_MS = Number(process.env.ATHAR_KEYS_TTL_MS || 60000);
/** Age at which the kept surah list is renewed. 0: do not fetch it at start. */
const SURAH_LIST_TTL_MS = Number(process.env.ATHAR_SURAH_LIST_TTL_MS || 6 * 60 * 60 * 1000);
const SURAH_LIST_RETRY_MS = 60000;
/** Local quran-muaalem app (assistive only — not a religious source of truth). */
const MUAALEM_URL = (process.env.MUAALEM_URL || "http://127.0.0.1:8001").replace(
  /\/+$/,
  "",
);
const MUAALEM_TIMEOUT_MS = Number(process.env.MUAALEM_TIMEOUT_MS || 60000);
/** 32 MiB ≈ 17 min of 16 kHz mono 16-bit WAV (what the frontend uploads). */
const MAX_UPLOAD_BYTES = positiveInt("ATHAR_MAX_UPLOAD_BYTES", 32 * 1024 * 1024);
const MAX_UPSTREAM_BYTES = positiveInt("ATHAR_MAX_UPSTREAM_BYTES", 8 * 1024 * 1024);
const MUAALEM_MAX_CONCURRENCY = positiveInt("ATHAR_MUAALEM_MAX_CONCURRENCY", 2);
const CORS_ORIGINS = (
  process.env.ATHAR_CORS_ORIGINS ||
  "https://atharulilm.or.tz,https://www.atharulilm.or.tz,http://localhost:5173,http://127.0.0.1:5173"
)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

function positiveInt(name, fallback) {
  const n = Number(process.env[name]);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

function envBase(name, fallback) {
  return (process.env[name] || fallback).trim().replace(/\/+$/, "");
}

const UPSTREAM = {
  quran: envBase("ATHAR_UPSTREAM_QURAN", "https://quranenc.com/api/v1"),
  hadeeth: envBase("ATHAR_UPSTREAM_HADEETH", "https://hadeethenc.com/api/v1"),
  // Live host is api.islamhouse.com (v1 path-key). api3.islamhouse.com is dead.
  islamhouse: envBase("ATHAR_UPSTREAM_ISLAMHOUSE", "https://api.islamhouse.com/v1"),
  // C-SRC delta: learner Quran reader uses fawazahmed0 for AR mushaf + EN/SW
  // (QuranEnc also has EN/SW; Swahili + Uthmani mushaf shipped via this CDN first).
  quranapi: envBase(
    "ATHAR_UPSTREAM_QURANAPI",
    "https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1",
  ),
  quranapiFallback: envBase(
    "ATHAR_UPSTREAM_QURANAPI_FALLBACK",
    "https://raw.githubusercontent.com/fawazahmed0/quran-api/1",
  ),
  // Technical audio timestamps + Al-Sa'di tafsir delivery (not a mushaf source).
  qurancom: envBase("ATHAR_UPSTREAM_QURANCOM", "https://api.quran.com/api/v4"),
  // Kutub shelf only — not a Salafi encyclopedia; grade ≠ Dorar hukm.
  ummah: envBase("ATHAR_UPSTREAM_UMMAH", "https://ummahapi.com/api"),
};

/** Al-Sa'di (Quran.com resource 91) — the only tafsir the gateway serves. */
const TAFSIR_SAADI_ID = 91;

/** Classical kutub (+ Nawawi/Qudsi 40). Skip dehlawi / search / random. */
const UMMAH_HADITH_COLLECTIONS = new Set([
  "bukhari",
  "muslim",
  "abudawud",
  "tirmidhi",
  "ibnmajah",
  "nasai",
  "malik",
  "nawawi",
  "qudsi",
]);

const MUAALEM_PATH = "/v1/muaalem/correct-recitation";

let keysCache = { islamhouse: "", dorar: "", fetchedAt: 0 };
let keysRefresh = null;
let muaalemInFlight = 0;

function envKeys() {
  return {
    islamhouse: (process.env.ISLAMHOUSE_API_KEY || "").trim(),
    dorar: (process.env.DORAR_API_KEY || "").trim(),
  };
}

function mergedKeys() {
  const fallback = envKeys();
  return {
    islamhouse: keysCache.islamhouse || fallback.islamhouse,
    dorar: keysCache.dorar || fallback.dorar,
  };
}

/** Only called by routes that need integration keys (IslamHouse, Dorar, health). */
function resolveKeys() {
  if (!KEYS_URL || !INTERNAL_TOKEN) return Promise.resolve(envKeys());
  if (Date.now() - keysCache.fetchedAt < KEYS_TTL_MS) {
    return Promise.resolve(mergedKeys());
  }
  // Concurrent callers share one in-flight refresh.
  if (!keysRefresh) {
    keysRefresh = refreshKeys().finally(() => {
      keysRefresh = null;
    });
  }
  return keysRefresh.then(mergedKeys);
}

async function refreshKeys() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), Math.min(TIMEOUT_MS, 5000));
  try {
    const res = await fetch(KEYS_URL, {
      signal: ctrl.signal,
      headers: {
        accept: "application/json",
        "x-athar-internal-token": INTERNAL_TOKEN,
      },
    });
    if (!res.ok) throw new Error("keys_http_error");
    const data = JSON.parse(await readCapped(res, MAX_UPSTREAM_BYTES));
    keysCache = {
      islamhouse: String(data.islamhouse_api_key || "").trim(),
      dorar: String(data.dorar_api_key || "").trim(),
      fetchedAt: Date.now(),
    };
  } catch {
    // Keep last good keys, but do not retry on every request.
    keysCache = { ...keysCache, fetchedAt: Date.now() };
  } finally {
    clearTimeout(timer);
  }
}

function allowOrigin(req) {
  const origin = req.headers.origin || "";
  if (origin && CORS_ORIGINS.includes(origin)) return origin;
  return "";
}

/**
 * JSON envelope. Successful upstream data may be cached briefly; everything
 * else (errors, health, correction) is no-store. Vary: Origin on all.
 */
function json(res, status, body, req, opts = {}) {
  const raw = JSON.stringify(body);
  const headers = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": opts.cache && status === 200 ? "public, max-age=300" : "no-store",
    vary: "Origin",
    ...(opts.headers || {}),
  };
  const origin = allowOrigin(req);
  if (origin) headers["access-control-allow-origin"] = origin;
  res.writeHead(status, headers);
  res.end(raw);
}

function capError() {
  const err = new Error("upstream_too_large");
  err.code = "upstream_too_large";
  return err;
}

/** Read a fetch Response body, aborting once it exceeds `max` bytes. */
async function readCapped(res, max) {
  const declared = Number(res.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > max) {
    await res.body?.cancel().catch(() => {});
    throw capError();
  }
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => {});
      throw capError();
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function parseJsonText(text) {
  try {
    return { valid: true, data: JSON.parse(text) };
  } catch {
    return { valid: false, data: null };
  }
}

/** Resolves with { ok, status, valid, data }. Throws on network/timeout/size. */
async function fetchUpstream(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { accept: "application/json" },
    });
    // HadeethEnc answers "nothing matched" with 204 and no body.
    if (res.status === 204) return { ok: true, status: 204, valid: true, data: [] };
    const text = await readCapped(res, MAX_UPSTREAM_BYTES);
    return { ok: res.ok, status: res.status, ...parseJsonText(text) };
  } finally {
    clearTimeout(timer);
  }
}

function failureFromError(err) {
  if (err?.code === "upstream_too_large") {
    return { status: 502, error: "upstream_too_large" };
  }
  if (err?.name === "AbortError") {
    return { status: 504, error: "upstream_timeout" };
  }
  return { status: 502, error: "upstream_failed" };
}

function withParams(base, p, searchParams) {
  const u = new URL(`${base}${p}`);
  searchParams.forEach((v, k) => u.searchParams.set(k, v));
  return u.toString();
}

function inRange(raw, min, max) {
  const n = Number(raw);
  return Number.isInteger(n) && n >= min && n <= max;
}

/**
 * Returns { urls } to try in order, { error, param } for bad input,
 * `null` when the path is not allowlisted, or { error } for missing keys.
 */
function buildUpstream(kind, path, searchParams, keys) {
  const p = path.startsWith("/") ? path : `/${path}`;
  if (kind === "quran") return { urls: [withParams(UPSTREAM.quran, p, searchParams)] };
  if (kind === "hadeeth") return { urls: [withParams(UPSTREAM.hadeeth, p, searchParams)] };
  if (kind === "islamhouse") {
    // Key from Admin Integrations (via keys URL) or host env — never commit a fallback.
    if (!keys.islamhouse) return { error: "islamhouse_key_required" };
    const base = `${UPSTREAM.islamhouse}/${encodeURIComponent(keys.islamhouse)}`;
    return { urls: [withParams(base, p, searchParams)] };
  }
  if (kind === "quranapi") {
    // Normalize to .min.json endpoints (CDN prefers min; fallback uses same path).
    if (!/^\/[A-Za-z0-9._/-]+$/.test(p) || p.includes("..")) return null;
    let np = p;
    if (!np.endsWith(".json")) {
      np = `${np.replace(/\/+$/, "")}.min.json`;
    } else if (!np.endsWith(".min.json")) {
      np = np.replace(/\.json$/, ".min.json");
    }
    return {
      urls: [
        `${UPSTREAM.quranapi}${np}`,
        `${UPSTREAM.quranapiFallback}${np.replace(/\.min\.json$/, ".json")}`,
      ],
    };
  }
  if (kind === "qurancom") {
    // Allowlist: chapter audio + segments, Al-Sa'di tafsir by_ayah, discovery only.
    const chapterAudio = p.match(/^\/chapter_recitations\/(\d{1,4})\/(\d{1,3})$/);
    const tafsir = p.match(/^\/tafsirs\/(\d{1,4})\/by_ayah\/(\d{1,3}):(\d{1,3})$/);
    const allowed =
      (chapterAudio && inRange(chapterAudio[2], 1, 114)) ||
      (tafsir &&
        Number(tafsir[1]) === TAFSIR_SAADI_ID &&
        inRange(tafsir[2], 1, 114) &&
        inRange(tafsir[3], 1, 286)) ||
      p === "/resources/tafsirs" ||
      p === "/resources/chapter_reciters";
    if (!allowed) return null;
    return { urls: [withParams(UPSTREAM.qurancom, p, searchParams)] };
  }
  if (kind === "ummah_hadith") {
    if (p === "/collections") {
      return { urls: [`${UPSTREAM.ummah}/hadith/collections`] };
    }
    if (p === "/search") {
      const q = searchParams.get("q");
      if (!q || q.length < 3 || q.length > 100) {
        return { error: "bad_param", param: "q" };
      }
      const collection = searchParams.get("collection");
      if (collection && !UMMAH_HADITH_COLLECTIONS.has(collection)) {
        return { error: "bad_param", param: "collection" };
      }
      const u = new URL(`${UPSTREAM.ummah}/hadith/search`);
      u.searchParams.set("q", q);
      if (collection) u.searchParams.set("collection", collection);
      const rawLimit = searchParams.get("limit");
      if (rawLimit) {
        if (!/^\d+$/.test(rawLimit) || !inRange(rawLimit, 1, 100)) {
          return { error: "bad_param", param: "limit" };
        }
        u.searchParams.set("limit", String(Number(rawLimit)));
      }
      return { urls: [u.toString()] };
    }
    const m = p.match(/^\/([a-z]+)(?:\/([0-9]+(?:\.[0-9]+)?))?$/);
    if (!m || !UMMAH_HADITH_COLLECTIONS.has(m[1])) return null;
    const u = new URL(
      `${UPSTREAM.ummah}/hadith/${m[1]}${m[2] ? `/${m[2]}` : ""}`,
    );
    const bounds = { page: [1, 10000], limit: [1, 100] };
    for (const key of Object.keys(bounds)) {
      if (!searchParams.has(key)) continue;
      const raw = searchParams.get(key);
      const [min, max] = bounds[key];
      if (!/^\d+$/.test(raw) || !inRange(raw, min, max)) {
        return { error: "bad_param", param: key };
      }
      u.searchParams.set(key, String(Number(raw)));
    }
    return { urls: [u.toString()] };
  }
  return null;
}

/**
 * Try each URL in order. Falls through on network error, timeout, invalid
 * JSON, or non-2xx. Only valid JSON with 2xx is returned as success.
 */
async function relayGet(req, res, kind, urls, extra = {}, onData = null) {
  let last = null;
  for (const url of urls) {
    let out;
    try {
      out = await fetchUpstream(url);
    } catch (err) {
      last = { kind: "failure", ...failureFromError(err) };
      continue;
    }
    if (!out.valid) {
      last = { kind: "failure", status: 502, error: "upstream_invalid_json" };
      continue;
    }
    if (out.ok) {
      onData?.(out.data);
      return json(
        res,
        200,
        { source: kind, upstream_status: out.status, data: out.data, ...extra },
        req,
        { cache: true },
      );
    }
    last = { kind: "http", status: out.status, data: out.data };
  }
  if (last?.kind === "http") {
    return json(
      res,
      last.status,
      { source: kind, upstream_status: last.status, data: last.data, ...extra },
      req,
    );
  }
  return json(
    res,
    last?.status || 502,
    {
      error: last?.error || "upstream_failed",
      source: kind,
    },
    req,
  );
}

/**
 * The Quran page cannot open without the surah list, so a copy stays in memory: it is
 * answered at once, however slow or broken the source is, and renewed behind the answer.
 */
let surahList = null; // { data, renewAt }
let surahListRenewal = null;

function keepSurahList(data) {
  if (!Array.isArray(data?.chapters) || data.chapters.length !== 114) return false;
  surahList = { data, renewAt: Date.now() + SURAH_LIST_TTL_MS };
  return true;
}

function renewSurahList(urls) {
  surahListRenewal ||= (async () => {
    for (const url of urls) {
      const out = await fetchUpstream(url).catch(() => null);
      if (out?.ok && keepSurahList(out.data)) return;
    }
    if (surahList) surahList.renewAt = Date.now() + SURAH_LIST_RETRY_MS;
  })().finally(() => {
    surahListRenewal = null;
  });
}

function relaySurahList(req, res, urls) {
  if (!surahList) return relayGet(req, res, "quranapi", urls, {}, keepSurahList);
  if (Date.now() >= surahList.renewAt) renewSurahList(urls);
  return json(
    res,
    200,
    { source: "quranapi", upstream_status: 200, data: surahList.data },
    req,
    { cache: true },
  );
}

function readRequestBody(req, max) {
  return new Promise((resolve, reject) => {
    const declared = Number(req.headers["content-length"]);
    if (Number.isFinite(declared) && declared > max) {
      req.resume();
      resolve(null);
      return;
    }
    const chunks = [];
    let total = 0;
    let settled = false;
    req.on("data", (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > max) {
        settled = true;
        chunks.length = 0;
        resolve(null);
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks));
    });
    req.on("error", (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

async function proxyMuaalemCorrect(req, res) {
  const contentType = String(req.headers["content-type"] || "");
  if (!contentType.toLowerCase().includes("multipart/form-data")) {
    return json(
      res,
      415,
      {
        error: "multipart_required",
        source: "muaalem",
        message: "POST multipart/form-data with audio file field `file`.",
      },
      req,
    );
  }
  if (muaalemInFlight >= MUAALEM_MAX_CONCURRENCY) {
    return json(
      res,
      429,
      {
        error: "muaalem_busy",
        source: "muaalem",
        message: "Too many recitation checks are running. Retry shortly.",
      },
      req,
      { headers: { "retry-after": "5" } },
    );
  }
  muaalemInFlight += 1;
  try {
    let body;
    try {
      body = await readRequestBody(req, MAX_UPLOAD_BYTES);
    } catch (err) {
      return json(
        res,
        400,
        {
          error: "bad_body",
          source: "muaalem",
          message: err instanceof Error ? err.message : String(err),
        },
        req,
      );
    }
    if (body === null) {
      return json(
        res,
        413,
        {
          error: "payload_too_large",
          source: "muaalem",
          message: `Audio upload exceeds ${MAX_UPLOAD_BYTES} bytes.`,
        },
        req,
      );
    }
    await forwardMuaalem(req, res, contentType, body);
  } finally {
    muaalemInFlight -= 1;
  }
}

async function forwardMuaalem(req, res, contentType, body) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), MUAALEM_TIMEOUT_MS);
  try {
    const upstream = await fetch(`${MUAALEM_URL}/correct-recitation`, {
      method: "POST",
      headers: { "content-type": contentType },
      body,
      signal: ctrl.signal,
    });
    const text = await readCapped(upstream, MAX_UPSTREAM_BYTES);
    const parsed = parseJsonText(text);
    if (!parsed.valid) {
      return json(
        res,
        502,
        {
          error: "muaalem_bad_response",
          source: "muaalem",
          upstream_status: upstream.status,
        },
        req,
      );
    }
    return json(
      res,
      upstream.status,
      {
        source: "muaalem",
        upstream_status: upstream.status,
        data: parsed.data,
        advisory:
          "Assistive only. Not a substitute for mushafahah with an authorized teacher. Not a religious source of truth (C-SRC).",
      },
      req,
    );
  } catch (err) {
    const timeout = err?.name === "AbortError";
    return json(
      res,
      timeout ? 504 : 502,
      {
        error: timeout ? "muaalem_timeout" : "muaalem_unreachable",
        source: "muaalem",
        message: err instanceof Error ? err.message : String(err),
        hint: "Start quran-muaalem app and set MUAALEM_URL.",
      },
      req,
    );
  } finally {
    clearTimeout(timer);
  }
}

async function route(req, res) {
  const url = new URL(req.url || "/", `http://${HOST}`);
  const pathname = url.pathname.replace(/\/+$/, "") || "/";

  if (req.method === "OPTIONS") {
    const origin = allowOrigin(req);
    if (!origin) {
      return json(res, 403, { error: "origin_not_allowed" }, req);
    }
    const allowPost = pathname === MUAALEM_PATH;
    res.writeHead(204, {
      "access-control-allow-origin": origin,
      "access-control-allow-methods": allowPost
        ? "GET, POST, OPTIONS"
        : "GET, OPTIONS",
      "access-control-allow-headers": "content-type",
      "cache-control": "no-store",
      vary: "Origin",
    });
    return res.end();
  }

  // C-GATE delta: sole POST exception — loopback muaalem assistive correction.
  if (req.method === "POST" && pathname === MUAALEM_PATH) {
    return proxyMuaalemCorrect(req, res);
  }

  if (req.method !== "GET") {
    return json(res, 405, { error: "method_not_allowed" }, req);
  }

  if (pathname === "/" || pathname === "/health") {
    const keys = await resolveKeys();
    return json(
      res,
      200,
      {
        service: "athar-gateway",
        ok: true,
        sources: [
          "quranenc",
          "hadeethenc",
          "islamhouse",
          "dorar",
          "quranapi",
          "qurancom",
          "ummah_hadith",
          "muaalem",
        ],
        dorar: keys.dorar ? "configured" : "token_required",
        islamhouse: keys.islamhouse ? "configured" : "key_required",
      },
      req,
    );
  }

  // Dorar requires an approved API token — do not scrape dorar.net HTML.
  if (pathname === "/v1/dorar/status" || pathname.startsWith("/v1/dorar/")) {
    const keys = await resolveKeys();
    if (!keys.dorar) {
      return json(
        res,
        501,
        {
          error: "dorar_token_required",
          source: "dorar",
          message:
            "Set Dorar token in Admin → Integrations (or DORAR_API_KEY on the gateway host). No HTML scrape.",
        },
        req,
      );
    }
    // shortcut: no Dorar upstream adapter yet — wire when token + docs arrive
    return json(
      res,
      501,
      {
        error: "dorar_not_wired",
        source: "dorar",
        message: "Token present but upstream adapter not implemented yet.",
      },
      req,
    );
  }

  // UmmahAPI kutub shelf (allowlisted collections only).
  const ummahHadith = pathname.match(/^\/v1\/ummah\/hadith(\/.*)?$/);
  if (ummahHadith) {
    const built = buildUpstream("ummah_hadith", ummahHadith[1] || "/", url.searchParams, null);
    if (built?.error === "bad_param") {
      return json(res, 400, { error: "bad_param", source: "ummah_hadith", param: built.param }, req);
    }
    if (!built) {
      return json(res, 403, { error: "path_not_allowed", source: "ummah_hadith" }, req);
    }
    return relayGet(req, res, "ummah_hadith", built.urls, {
      advisory:
        "Kutub text via UmmahAPI. Collection-level grade is not Dorar hukm. HadeethEnc remains the curated encyclopedia (C-SRC).",
    });
  }

  // /v1/quran/...  /v1/hadeeth/...  /v1/islamhouse/...  /v1/quranapi/...  /v1/qurancom/...
  const m = pathname.match(/^\/v1\/(quran|hadeeth|islamhouse|quranapi|qurancom)(\/.*)?$/);
  if (!m) {
    return json(
      res,
      404,
      {
        error: "not_found",
        hint: "GET /v1/quran/*, /v1/hadeeth/*, /v1/islamhouse/*, /v1/quranapi/*, /v1/qurancom/*, /v1/ummah/hadith/*, POST /v1/muaalem/correct-recitation, /v1/dorar/status, /health",
      },
      req,
    );
  }

  const kind = m[1];
  const path = m[2] || "/";
  const keys = kind === "islamhouse" ? await resolveKeys() : null;
  const built = buildUpstream(kind, path, url.searchParams, keys || {});
  if (built?.error === "islamhouse_key_required") {
    return json(
      res,
      501,
      {
        error: "islamhouse_key_required",
        source: "islamhouse",
        message:
          "Set IslamHouse key in Admin → Integrations (or ISLAMHOUSE_API_KEY on the gateway host). No committed fallback key.",
      },
      req,
    );
  }
  if (built?.error === "bad_param") {
    return json(res, 400, { error: "bad_param", source: kind, param: built.param }, req);
  }
  if (!built) {
    return json(
      res,
      kind === "qurancom" ? 403 : 400,
      {
        error: kind === "qurancom" ? "path_not_allowed" : "bad_source",
      },
      req,
    );
  }
  if (kind === "quranapi" && /^\/info(\.min)?(\.json)?$/.test(path)) {
    return relaySurahList(req, res, built.urls);
  }
  return relayGet(req, res, kind, built.urls);
}

const server = http.createServer((req, res) => {
  route(req, res).catch(() => {
    if (!res.headersSent) {
      json(res, 500, { error: "internal_error" }, req);
    } else {
      res.end();
    }
  });
});

server.listen(PORT, HOST, () => {
  const { port } = server.address();
  console.log(`athar-gateway listening on http://${HOST}:${port}`);
  if (SURAH_LIST_TTL_MS > 0) renewSurahList(buildUpstream("quranapi", "/info").urls);
});

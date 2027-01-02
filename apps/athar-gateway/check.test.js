import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Local stub upstream: routes by longest path prefix, records every call. */
function startStub() {
  const routes = new Map();
  const calls = [];
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("error", () => {});
    req.on("end", () => {
      const body = Buffer.concat(chunks);
      const pathname = new URL(req.url, "http://stub").pathname;
      calls.push({ method: req.method, url: req.url, headers: req.headers, body });
      const prefix = [...routes.keys()]
        .filter((k) => pathname.startsWith(k))
        .sort((a, b) => b.length - a.length)[0];
      if (!prefix) {
        res.writeHead(404, { "content-type": "application/json" });
        return res.end('{"stub":"unrouted"}');
      }
      routes.get(prefix)(req, res, body);
    });
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      resolve({
        base: `http://127.0.0.1:${server.address().port}`,
        calls,
        route(prefix, fn) {
          routes.set(prefix, fn);
        },
        close() {
          return new Promise((r) => {
            server.closeAllConnections();
            server.close(() => r());
          });
        },
      });
    });
  });
}

const sendJson = (obj, status = 200) => (req, res) => {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(obj));
};

function startGateway(env) {
  const inherited = Object.fromEntries(
    Object.entries(process.env).filter(
      ([k]) => !/^(ATHAR_|MUAALEM_|ISLAMHOUSE_|DORAR_)/.test(k),
    ),
  );
  const child = spawn(process.execPath, ["server.js"], {
    cwd: __dirname,
    env: {
      ...inherited,
      ATHAR_GATEWAY_PORT: "0",
      ATHAR_GATEWAY_HOST: "127.0.0.1",
      ...env,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let stderr = "";
  child.stderr.on("data", (c) => {
    stderr += c;
  });
  return new Promise((resolve, reject) => {
    let out = "";
    child.stdout.on("data", (c) => {
      out += c;
      const m = out.match(/listening on (http:\/\/\S+)/);
      if (m) {
        resolve({
          base: m[1],
          stop: () =>
            new Promise((r) => {
              if (child.exitCode !== null) return r();
              child.once("exit", () => r());
              child.kill("SIGTERM");
            }),
        });
      }
    });
    child.once("exit", (code) =>
      reject(new Error(`gateway exited ${code}: ${stderr.slice(-300)}`)),
    );
  });
}

function request(base, { method = "GET", path = "/", headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(new URL(path, base), { method, headers }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () =>
        resolve({
          status: res.statusCode,
          headers: res.headers,
          text: Buffer.concat(chunks).toString("utf8"),
        }),
      );
    });
    req.on("error", reject);
    if (Array.isArray(body)) {
      for (const c of body) req.write(c);
      req.end();
    } else {
      req.end(body ?? undefined);
    }
  });
}

const getJson = async (base, path, headers) => {
  const r = await request(base, { path, headers });
  return { ...r, body: JSON.parse(r.text) };
};

function multipart(fileBytes) {
  const boundary = "----atharTestBoundary";
  const head = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n`,
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`);
  return {
    headers: { "content-type": `multipart/form-data; boundary=${boundary}` },
    parts: [head, fileBytes, tail],
    length: head.length + fileBytes.length + tail.length,
  };
}

function baseEnv(stub, extra = {}) {
  return {
    ATHAR_UPSTREAM_QURAN: `${stub.base}/quranenc/api/v1`,
    ATHAR_UPSTREAM_HADEETH: `${stub.base}/hadeeth/api/v1`,
    ATHAR_UPSTREAM_ISLAMHOUSE: `${stub.base}/islamhouse/v1`,
    ATHAR_UPSTREAM_QURANAPI: `${stub.base}/quranapi-cdn`,
    ATHAR_UPSTREAM_QURANAPI_FALLBACK: `${stub.base}/quranapi-raw`,
    ATHAR_UPSTREAM_QURANCOM: `${stub.base}/qurancom/api/v4`,
    ATHAR_UPSTREAM_UMMAH: `${stub.base}/ummah/api`,
    MUAALEM_URL: `${stub.base}/muaalem`,
    ATHAR_FETCH_TIMEOUT_MS: "1000",
    ATHAR_SURAH_LIST_TTL_MS: "0", // no call of its own at start: tests count calls
    ...extra,
  };
}

async function setup(t, env = {}) {
  const stub = await startStub();
  t.after(() => stub.close());
  const extra = typeof env === "function" ? env(stub) : env;
  const gw = await startGateway(baseEnv(stub, extra));
  t.after(() => gw.stop());
  return { stub, gw: gw.base };
}

test("health: no-store, Vary Origin, no internal upstream URL", async (t) => {
  const { gw } = await setup(t);
  const r = await request(gw, { path: "/health" });
  assert.equal(r.status, 200);
  assert.equal(r.headers["cache-control"], "no-store");
  assert.equal(r.headers.vary, "Origin");
  const body = JSON.parse(r.text);
  assert.equal(body.ok, true);
  assert.equal(body.islamhouse, "key_required");
  assert.equal(body.dorar, "token_required");
  assert.equal(body.muaalem, undefined);
  assert.ok(body.sources.includes("muaalem"));
  assert.ok(body.sources.includes("ummah_hadith"));
  assert.ok(!/https?:|127\.0\.0\.1/.test(r.text));
});

test("quran passthrough keeps envelope and short public cache", async (t) => {
  const { stub, gw } = await setup(t);
  stub.route("/quranenc", sendJson({ data: [{ key: "eng" }] }));
  const r = await getJson(gw, "/v1/quran/translations/list");
  assert.equal(r.status, 200);
  assert.equal(r.headers["cache-control"], "public, max-age=300");
  assert.equal(r.body.source, "quran");
  assert.equal(r.body.upstream_status, 200);
  assert.equal(r.body.data.data[0].key, "eng");
  assert.equal(stub.calls.at(-1).url, "/quranenc/api/v1/translations/list");
});

test("hadeeth search with no match (204) is an empty list, not an error", async (t) => {
  const { stub, gw } = await setup(t);
  stub.route("/hadeeth", (req, res) => {
    res.writeHead(204);
    res.end();
  });
  const r = await getJson(gw, "/v1/hadeeth/hadeeths/search/?language=en&phrase=zzz");
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.data, []);
});

test("upstream 4xx JSON is relayed with no-store", async (t) => {
  const { stub, gw } = await setup(t);
  stub.route("/quranenc", sendJson({ error: "nope" }, 404));
  const r = await getJson(gw, "/v1/quran/translation/sura/x/1");
  assert.equal(r.status, 404);
  assert.equal(r.headers["cache-control"], "no-store");
  assert.equal(r.body.source, "quran");
  assert.equal(r.body.data.error, "nope");
});

test("quranapi falls back to raw CDN on network error", async (t) => {
  const { stub, gw } = await setup(t);
  stub.route("/quranapi-cdn", (req) => req.socket.destroy());
  stub.route("/quranapi-raw", sendJson({ chapter: [{ verse: 1 }] }));
  const r = await getJson(gw, "/v1/quranapi/editions/ara-quranuthmanihaf/1");
  assert.equal(r.status, 200);
  assert.equal(r.body.data.chapter[0].verse, 1);
  assert.equal(stub.calls.at(-1).url, "/quranapi-raw/editions/ara-quranuthmanihaf/1.json");
});

test("quranapi falls back on invalid JSON and never returns raw text", async (t) => {
  const { stub, gw } = await setup(t);
  stub.route("/quranapi-cdn", (req, res) => {
    res.writeHead(200, { "content-type": "text/html" });
    res.end("<html>oops</html>");
  });
  stub.route("/quranapi-raw", sendJson({ chapter: [{ verse: 2 }] }));
  const ok = await getJson(gw, "/v1/quranapi/info");
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.chapter[0].verse, 2);

  stub.route("/quranapi-raw", (req, res) => {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("still not json");
  });
  const bad = await request(gw, { path: "/v1/quranapi/info" });
  assert.equal(bad.status, 502);
  assert.equal(bad.headers["cache-control"], "no-store");
  assert.ok(!bad.text.includes("oops"));
  assert.ok(!bad.text.includes("still not json"));
  const body = JSON.parse(bad.text);
  assert.equal(body.error, "upstream_invalid_json");
  assert.equal(body.data, undefined);
  assert.equal(body.raw, undefined);
});

const surahList = (name = "first") => ({
  chapters: Array.from({ length: 114 }, (_, i) => ({ chapter: i + 1, name })),
});
const until = async (check) => {
  for (let i = 0; i < 100 && !check(); i++) await new Promise((r) => setTimeout(r, 20));
  assert.ok(check(), "condition not met in 2 s");
};

test("surah list: fetched at start, then served from the copy when the source hangs", async (t) => {
  const stub = await startStub();
  t.after(() => stub.close());
  stub.route("/cdn/info", sendJson(surahList()));
  const gw = await startGateway({
    ATHAR_UPSTREAM_QURANAPI: `${stub.base}/cdn`,
    ATHAR_UPSTREAM_QURANAPI_FALLBACK: `${stub.base}/raw`,
  });
  t.after(() => gw.stop());
  await until(() => stub.calls.length === 1);
  assert.equal((await request(gw.base, { path: "/v1/quranapi/info" })).status, 200);
  const before = stub.calls.length;
  stub.route("/cdn/info", () => {}); // never answers
  for (const path of ["/v1/quranapi/info", "/v1/quranapi/info.json", "/v1/quranapi/info.min.json"]) {
    const r = await request(gw.base, { path });
    assert.equal(r.status, 200);
    assert.equal(r.headers["cache-control"], "public, max-age=300");
    assert.deepEqual(JSON.parse(r.text), { source: "quranapi", upstream_status: 200, data: surahList() });
  }
  assert.equal(stub.calls.length, before);
});

test("surah list: an old copy is served at once and renewed behind it", async (t) => {
  const stub = await startStub();
  t.after(() => stub.close());
  stub.route("/cdn/info", sendJson(surahList()));
  const gw = await startGateway({
    ATHAR_UPSTREAM_QURANAPI: `${stub.base}/cdn`,
    ATHAR_UPSTREAM_QURANAPI_FALLBACK: `${stub.base}/raw`,
    ATHAR_SURAH_LIST_TTL_MS: "1",
  });
  t.after(() => gw.stop());
  const name = async () =>
    JSON.parse((await request(gw.base, { path: "/v1/quranapi/info" })).text).data.chapters[0].name;
  assert.equal(await name(), "first");
  stub.route("/cdn/info", sendJson(surahList("second")));
  let seen = await name();
  for (let i = 0; i < 50 && seen !== "second"; i++) {
    await new Promise((r) => setTimeout(r, 20));
    seen = await name();
  }
  assert.equal(seen, "second");
});

test("surah list: a broken or short answer never replaces the copy, and a failing source is not hammered", async (t) => {
  const stub = await startStub();
  t.after(() => stub.close());
  stub.route("/cdn/info", sendJson(surahList()));
  const gw = await startGateway({
    ATHAR_UPSTREAM_QURANAPI: `${stub.base}/cdn`,
    ATHAR_UPSTREAM_QURANAPI_FALLBACK: `${stub.base}/raw`,
    ATHAR_SURAH_LIST_TTL_MS: "1",
  });
  t.after(() => gw.stop());
  assert.equal((await request(gw.base, { path: "/v1/quranapi/info" })).status, 200);
  stub.route("/cdn/info", sendJson({ chapters: [] }));
  await new Promise((r) => setTimeout(r, 50));
  const before = stub.calls.length;
  for (let i = 0; i < 10; i++) {
    const r = await request(gw.base, { path: "/v1/quranapi/info" });
    assert.equal(JSON.parse(r.text).data.chapters.length, 114);
  }
  assert.ok(stub.calls.length - before <= 4, `${stub.calls.length - before} calls`);
});

test("quranapi rejects paths with unsafe characters", async (t) => {
  const { gw } = await setup(t);
  const r = await getJson(gw, "/v1/quranapi/editions/a%20b/1");
  assert.equal(r.status, 400);
  assert.equal(r.body.error, "bad_source");
});

test("qurancom allowlist: tafsir only Al-Sa'di (id 91)", async (t) => {
  const { stub, gw } = await setup(t);
  stub.route("/qurancom", sendJson({ tafsir: { text: "<p>x</p>" } }));
  const ok = await getJson(gw, "/v1/qurancom/tafsirs/91/by_ayah/1:1");
  assert.equal(ok.status, 200);
  assert.equal(ok.body.source, "qurancom");

  for (const p of [
    "/v1/qurancom/tafsirs/7/by_ayah/1:1",
    "/v1/qurancom/tafsirs/169/by_ayah/1:1",
    "/v1/qurancom/tafsirs/91/by_ayah/115:1",
    "/v1/qurancom/chapter_recitations/7/115",
    "/v1/qurancom/verses/uthmani",
  ]) {
    const r = await request(gw, { path: p });
    assert.equal(r.status, 403, p);
  }
  assert.ok(!stub.calls.some((c) => c.url.includes("/tafsirs/7/")));

  const timed = await getJson(gw, "/v1/qurancom/chapter_recitations/7/1?segments=true");
  assert.equal(timed.status, 200);
});

test("upstream body over the size cap is refused (declared and streamed)", async (t) => {
  const { stub, gw } = await setup(t, { ATHAR_MAX_UPSTREAM_BYTES: "2048" });
  stub.route("/quranenc", sendJson({ big: "x".repeat(10000) }));
  const declared = await getJson(gw, "/v1/quran/translations/list");
  assert.equal(declared.status, 502);
  assert.equal(declared.body.error, "upstream_too_large");

  stub.route("/hadeeth", (req, res) => {
    res.writeHead(200, { "content-type": "application/json" });
    for (let i = 0; i < 10; i += 1) res.write("x".repeat(1000));
    res.end();
  });
  const streamed = await getJson(gw, "/v1/hadeeth/languages");
  assert.equal(streamed.status, 502);
  assert.equal(streamed.body.error, "upstream_too_large");
});

test("upstream that stalls mid-body times out (timeout covers body read)", async (t) => {
  const { stub, gw } = await setup(t, { ATHAR_FETCH_TIMEOUT_MS: "300" });
  stub.route("/quranenc", (req, res) => {
    res.writeHead(200, { "content-type": "application/json" });
    res.write('{"a":');
  });
  const started = Date.now();
  const r = await getJson(gw, "/v1/quran/translations/list");
  assert.equal(r.status, 504);
  assert.equal(r.body.error, "upstream_timeout");
  assert.equal(r.headers["cache-control"], "no-store");
  assert.ok(Date.now() - started < 5000);
});

test("ummah page and limit are validated before upstream", async (t) => {
  const { stub, gw } = await setup(t);
  stub.route("/ummah", sendJson({ success: true, data: [] }));
  for (const q of ["page=0", "page=abc", "limit=101", "limit=-1", "limit=1.5"]) {
    const r = await getJson(gw, `/v1/ummah/hadith/bukhari?${q}`);
    assert.equal(r.status, 400, q);
    assert.equal(r.body.error, "bad_param");
  }
  assert.equal(stub.calls.length, 0);

  const ok = await getJson(gw, "/v1/ummah/hadith/bukhari?page=2&limit=20");
  assert.equal(ok.status, 200);
  assert.equal(ok.body.source, "ummah_hadith");
  assert.ok(ok.body.advisory);
  assert.equal(stub.calls.at(-1).url, "/ummah/api/hadith/bukhari?page=2&limit=20");

  const blocked = await request(gw, { path: "/v1/ummah/hadith/search?q=x" });
  assert.equal(blocked.status, 400);
  const bBody = JSON.parse(blocked.text);
  assert.equal(bBody.error, "bad_param");
  assert.equal(bBody.param, "q");
});

test("ummah hadith search proxies q, collection and limit, validates params", async (t) => {
  const { stub, gw } = await setup(t);
  stub.route("/ummah", sendJson({ success: true, data: [] }));

  const noQ = await getJson(gw, "/v1/ummah/hadith/search?collection=bukhari");
  assert.equal(noQ.status, 400);
  assert.equal(noQ.body.error, "bad_param");
  assert.equal(noQ.body.param, "q");

  const short = await getJson(gw, "/v1/ummah/hadith/search?q=ab");
  assert.equal(short.status, 400);
  const long = await getJson(gw, "/v1/ummah/hadith/search?q=" + "a".repeat(101));
  assert.equal(long.status, 400);

  const badColl = await getJson(gw, "/v1/ummah/hadith/search?q=salat&collection=forty-nawawi");
  assert.equal(badColl.status, 400);
  assert.equal(badColl.body.param, "collection");

  const badLimit = await getJson(gw, "/v1/ummah/hadith/search?q=salat&limit=0");
  assert.equal(badLimit.status, 400);
  assert.equal(badLimit.body.param, "limit");
  assert.equal(stub.calls.length, 0);

  const ok = await getJson(
    gw,
    "/v1/ummah/hadith/search?q=salat&collection=bukhari&limit=20",
  );
  assert.equal(ok.status, 200);
  assert.equal(ok.body.source, "ummah_hadith");
  assert.equal(
    stub.calls.at(-1).url,
    "/ummah/api/hadith/search?q=salat&collection=bukhari&limit=20",
  );
});

test("integration keys: only IslamHouse routes resolve them, refresh is shared", async (t) => {
  let keysCalls = 0;
  const { stub, gw } = await setup(t, (s) => ({
    ATHAR_KEYS_URL: `${s.base}/keys`,
    ATHAR_INTERNAL_TOKEN: "test-internal-token",
  }));
  stub.route("/keys", (req, res) => {
    keysCalls += 1;
    setTimeout(
      () => sendJson({ islamhouse_api_key: "fake-ih-key", dorar_api_key: "" })(req, res),
      100,
    );
  });
  stub.route("/islamhouse", sendJson({ data: [] }));
  stub.route("/quranenc", sendJson({ data: [] }));
  const quran = await getJson(gw, "/v1/quran/translations/list");
  assert.equal(quran.status, 200);
  assert.equal(keysCalls, 0);

  const burst = await Promise.all(
    Array.from({ length: 5 }, () => getJson(gw, "/v1/islamhouse/main/books/ar/ar/1/25/json/")),
  );
  assert.ok(burst.every((r) => r.status === 200));
  assert.equal(keysCalls, 1);
  assert.ok(stub.calls.at(-1).url.startsWith("/islamhouse/v1/fake-ih-key/"));

  const health = await getJson(gw, "/health");
  assert.equal(health.body.islamhouse, "configured");
  assert.equal(keysCalls, 1);
});

test("integration keys: failing keys endpoint is not hammered", async (t) => {
  let keysCalls = 0;
  const { stub, gw } = await setup(t, (s) => ({
    ATHAR_KEYS_URL: `${s.base}/keys`,
    ATHAR_INTERNAL_TOKEN: "test-internal-token",
  }));
  stub.route("/keys", (req, res) => {
    keysCalls += 1;
    res.writeHead(500);
    res.end();
  });
  for (let i = 0; i < 3; i += 1) {
    const r = await getJson(gw, "/v1/islamhouse/main/sitecontent/ar/ar/json");
    assert.equal(r.status, 501);
    assert.equal(r.body.error, "islamhouse_key_required");
    assert.equal(r.headers["cache-control"], "no-store");
  }
  assert.equal(keysCalls, 1);
});

test("muaalem: forwards multipart, correction response is no-store", async (t) => {
  const { stub, gw } = await setup(t);
  stub.route(
    "/muaalem",
    sendJson({ errors: [], start: { sura_idx: 1, aya_idx: 1 }, uthmani_text: "x" }),
  );
  const mp = multipart(Buffer.from("RIFF....WAVE"));
  const r = await request(gw, {
    method: "POST",
    path: "/v1/muaalem/correct-recitation",
    headers: { ...mp.headers, "content-length": String(mp.length) },
    body: mp.parts,
  });
  assert.equal(r.status, 200);
  assert.equal(r.headers["cache-control"], "no-store");
  const body = JSON.parse(r.text);
  assert.equal(body.source, "muaalem");
  assert.deepEqual(body.data.errors, []);
  assert.ok(body.advisory.includes("Assistive"));
  const forwarded = stub.calls.at(-1);
  assert.equal(forwarded.url, "/muaalem/correct-recitation");
  assert.equal(forwarded.headers["content-type"], mp.headers["content-type"]);
});

test("muaalem: oversized upload is 413 (declared length and streamed)", async (t) => {
  const { stub, gw } = await setup(t, { ATHAR_MAX_UPLOAD_BYTES: "1024" });
  stub.route("/muaalem", sendJson({ errors: [] }));
  const big = multipart(Buffer.alloc(4096, 1));
  const declared = await request(gw, {
    method: "POST",
    path: "/v1/muaalem/correct-recitation",
    headers: { ...big.headers, "content-length": String(big.length) },
    body: big.parts,
  });
  assert.equal(declared.status, 413);
  assert.equal(JSON.parse(declared.text).error, "payload_too_large");

  const streamed = await request(gw, {
    method: "POST",
    path: "/v1/muaalem/correct-recitation",
    headers: big.headers,
    body: big.parts,
  });
  assert.equal(streamed.status, 413);
  assert.equal(streamed.headers["cache-control"], "no-store");
  assert.equal(stub.calls.length, 0);
});

test("muaalem: concurrency cap returns 429 while a check is in flight", async (t) => {
  const { stub, gw } = await setup(t, { ATHAR_MUAALEM_MAX_CONCURRENCY: "1" });
  stub.route("/muaalem", (req, res) => {
    setTimeout(() => sendJson({ errors: [] })(req, res), 400);
  });
  const mp = multipart(Buffer.from("RIFF"));
  const send = () =>
    request(gw, {
      method: "POST",
      path: "/v1/muaalem/correct-recitation",
      headers: { ...mp.headers, "content-length": String(mp.length) },
      body: mp.parts,
    });
  const [a, b] = await Promise.all([send(), send()]);
  assert.deepEqual([a.status, b.status].sort(), [200, 429]);
  const busy = a.status === 429 ? a : b;
  assert.equal(busy.headers["retry-after"], "5");
  assert.equal(JSON.parse(busy.text).error, "muaalem_busy");
});

test("muaalem: non-JSON success from upstream is a 502, not passed through", async (t) => {
  const { stub, gw } = await setup(t);
  stub.route("/muaalem", (req, res) => {
    res.writeHead(200, { "content-type": "text/html" });
    res.end("<html>not json</html>");
  });
  const mp = multipart(Buffer.from("RIFF"));
  const r = await request(gw, {
    method: "POST",
    path: "/v1/muaalem/correct-recitation",
    headers: { ...mp.headers, "content-length": String(mp.length) },
    body: mp.parts,
  });
  assert.equal(r.status, 502);
  const body = JSON.parse(r.text);
  assert.equal(body.error, "muaalem_bad_response");
  assert.equal(body.data, undefined);
  assert.ok(!r.text.includes("not json"));
});

test("muaalem: unreachable engine is a 502 with a hint, no-store", async (t) => {
  const closed = await startStub();
  const deadBase = closed.base;
  await closed.close();
  const { gw } = await setup(t, { MUAALEM_URL: deadBase });
  const mp = multipart(Buffer.from("RIFF"));
  const r = await request(gw, {
    method: "POST",
    path: "/v1/muaalem/correct-recitation",
    headers: { ...mp.headers, "content-length": String(mp.length) },
    body: mp.parts,
  });
  assert.equal(r.status, 502);
  assert.equal(r.headers["cache-control"], "no-store");
  const body = JSON.parse(r.text);
  assert.equal(body.error, "muaalem_unreachable");
  assert.equal(body.source, "muaalem");
  assert.ok(body.hint);
});

test("CORS, method and not-found responses", async (t) => {
  const { gw } = await setup(t);
  const allowed = await request(gw, {
    method: "OPTIONS",
    path: "/v1/quran/translations/list",
    headers: { origin: "http://localhost:5173" },
  });
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers["access-control-allow-origin"], "http://localhost:5173");
  assert.equal(allowed.headers.vary, "Origin");

  const denied = await request(gw, {
    method: "OPTIONS",
    path: "/v1/quran/translations/list",
    headers: { origin: "https://evil.example" },
  });
  assert.equal(denied.status, 403);
  assert.equal(denied.headers["access-control-allow-origin"], undefined);

  const put = await request(gw, { method: "PUT", path: "/v1/quran/x" });
  assert.equal(put.status, 405);
  assert.equal(put.headers["cache-control"], "no-store");

  const missing = await request(gw, { path: "/v1/unknown", headers: { origin: "http://localhost:5173" } });
  assert.equal(missing.status, 404);
  assert.equal(missing.headers["cache-control"], "no-store");
  assert.equal(missing.headers.vary, "Origin");

  const dorar = await request(gw, { path: "/v1/dorar/status" });
  assert.equal(dorar.status, 501);
  assert.equal(JSON.parse(dorar.text).error, "dorar_token_required");
  assert.equal(dorar.headers["cache-control"], "no-store");
});

test("hadeeth and quran happy paths stay on the stub", async (t) => {
  const { stub, gw } = await setup(t);
  stub.route("/hadeeth", sendJson({ data: [{ language: "ar" }] }));
  const r = await getJson(gw, "/v1/hadeeth/languages");
  assert.equal(r.status, 200);
  assert.equal(r.body.source, "hadeeth");
  assert.equal(r.body.data.data[0].language, "ar");
  assert.equal(stub.calls.length, 1);
});

// server.cjs 的行為測試：在暫存資料夾起一個伺服器（暫存的家目錄與暫存區），鎖住 /api/* 現在的回應。
// node test/server.test.cjs（npm test 會跑）。純 assert，不需框架。
"use strict";
const assert = require("assert");
const fs = require("fs"), path = require("path"), os = require("os"), http = require("http"), crypto = require("crypto");
const { spawn } = require("child_process");
const { normText } = require("../reviewer-diff.js");

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), "mdr-server-test-"));
const HOME = path.join(ROOT, "home"), TMP = path.join(ROOT, "tmp"), DOCS = path.join(ROOT, "docs");
for (const d of [HOME, TMP, DOCS]) fs.mkdirSync(d, { recursive: true });
const PORT = 20000 + Math.floor(Math.random() * 20000);
const sha = t => crypto.createHash("sha256").update(normText(t), "utf8").digest("hex");
const side = md => md.replace(/\.md$/i, "") + ".review.json";
const readSide = md => JSON.parse(fs.readFileSync(side(md), "utf8"));

function req(method, p, body, host) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? null : Buffer.from(JSON.stringify(body));
    const r = http.request({ host: "127.0.0.1", port: PORT, method, path: p,
      headers: Object.assign({ Host: host || ("127.0.0.1:" + PORT) }, data ? { "Content-Type": "application/json", "Content-Length": data.length } : {}) },
      res => { let s = ""; res.setEncoding("utf8"); res.on("data", c => s += c); res.on("end", () => { let j = null; try { j = JSON.parse(s); } catch (_) {} resolve({ status: res.statusCode, body: j, text: s }); }); });
    r.on("error", reject);
    if (data) r.write(data);
    r.end();
  });
}

let server, TOKEN;
function start() {
  return new Promise((resolve, reject) => {
    const env = Object.assign({}, process.env, { MDR_PORT: String(PORT), HOME, USERPROFILE: HOME, TEMP: TMP, TMP, TMPDIR: TMP });
    server = spawn(process.execPath, [path.join(__dirname, "..", "server.cjs")], { env, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    const timer = setTimeout(() => reject(new Error("server did not start: " + out)), 10000);
    server.stdout.on("data", c => { out += c; if (/READY/.test(out)) { clearTimeout(timer);
      TOKEN = JSON.parse(fs.readFileSync(path.join(TMP, "md-reviewer-server-" + PORT + ".json"), "utf8")).token; resolve(); } });
    server.stderr.on("data", c => { out += c; });
  });
}

let n = 0;
async function t(name, fn) { await fn(); n++; console.log("ok -", name); }
const q = o => "?" + new URLSearchParams(Object.assign({ token: TOKEN }, o)).toString();

(async () => {
  await start();
  try {
    const A = path.join(DOCS, "a.md");
    const TEXT = "# A\r\n\r\nPara one.  \r\n";
    fs.writeFileSync(A, TEXT);

    await t("沒有 token 或 Host 不對 → 403", async () => {
      assert.strictEqual((await req("GET", "/api/file?path=" + encodeURIComponent(A))).status, 403);
      assert.strictEqual((await req("GET", "/api/ping", undefined, "evil.example:" + PORT)).status, 403);
      assert.deepStrictEqual((await req("GET", "/api/ping")).body, { ok: true });
    });

    await t("/api/file：沒有審閱紀錄檔", async () => {
      const r = await req("GET", "/api/file" + q({ path: A }));
      assert.strictEqual(r.status, 200);
      assert.deepStrictEqual(r.body, { ok: true, path: A, dir: DOCS, name: "a.md", content: TEXT,
        annotations: [], review: null, updatedAt: null, generalComment: "", hash: sha(TEXT), sidecarError: null });
    });

    let base;
    const ann1 = { id: "a1", line: 3, quote: "Para", comment: "c", status: "open", kind: "see-comment", future: { x: 1 } };
    await t("/api/save：第一次存檔（base 為 null）寫入 file、schema、updatedAt", async () => {
      const r = await req("POST", "/api/save", { token: TOKEN, path: A, base: null, annotations: [ann1] });
      assert.strictEqual(r.status, 200);
      assert.strictEqual(r.body.ok, true);
      assert.strictEqual(r.body.sidecar, side(A));
      assert.strictEqual(r.body.review, null);
      const s = readSide(A);
      assert.deepStrictEqual(Object.keys(s).sort(), ["annotations", "file", "schema", "updatedAt"]);
      assert.deepStrictEqual(s.annotations, [ann1]);
      assert.strictEqual(s.file, "a.md"); assert.strictEqual(s.schema, 1);
      assert.strictEqual(s.updatedAt, r.body.updatedAt);
      base = r.body.updatedAt;
    });

    await t("/api/save：base 對不上 → 409 conflict，檔案不變", async () => {
      const before = fs.readFileSync(side(A), "utf8");
      const r = await req("POST", "/api/save", { token: TOKEN, path: A, base: "1999-01-01T00:00:00.000Z", annotations: [] });
      assert.deepStrictEqual([r.status, r.body], [409, { ok: false, error: "conflict" }]);
      assert.strictEqual(fs.readFileSync(side(A), "utf8"), before);
    });

    await t("/api/save：保留沒管到的頂層欄位；generalComment 有帶鍵才管", async () => {
      const s = readSide(A); s.extra = { keep: true }; fs.writeFileSync(side(A), JSON.stringify(s, null, 2));
      let r = await req("POST", "/api/save", { token: TOKEN, path: A, base, annotations: [ann1], generalComment: "整體意見" });
      assert.strictEqual(r.status, 200); base = r.body.updatedAt;
      assert.deepStrictEqual(readSide(A).extra, { keep: true });
      assert.strictEqual(readSide(A).generalComment, "整體意見");
      r = await req("POST", "/api/save", { token: TOKEN, path: A, base, annotations: [] });
      assert.strictEqual(r.status, 200); base = r.body.updatedAt;
      assert.strictEqual(readSide(A).generalComment, "整體意見");
      assert.deepStrictEqual(readSide(A).annotations, []);
      r = await req("POST", "/api/save", { token: TOKEN, path: A, base, annotations: [ann1], generalComment: "   " });
      assert.strictEqual(r.status, 200); base = r.body.updatedAt;
      assert.strictEqual("generalComment" in readSide(A), false);
    });

    await t("/api/file：有審閱紀錄檔時帶回內容與 updatedAt", async () => {
      const r = await req("GET", "/api/file" + q({ path: A }));
      assert.deepStrictEqual(r.body.annotations, [ann1]);
      assert.strictEqual(r.body.updatedAt, base);
      assert.strictEqual(r.body.generalComment, "");
      assert.strictEqual(r.body.sidecarError, null);
    });

    await t("/api/review：格式不對 400、指紋不是磁碟現值 409 stale、base 不對 409 conflict", async () => {
      let r = await req("POST", "/api/review", { token: TOKEN, path: A, base, done: true, hash: "zz" });
      assert.deepStrictEqual([r.status, r.body], [400, { ok: false, error: "bad hash" }]);
      r = await req("POST", "/api/review", { token: TOKEN, path: A, base, done: true, hash: "0".repeat(64) });
      assert.deepStrictEqual([r.status, r.body], [409, { ok: false, error: "stale" }]);
      r = await req("POST", "/api/review", { token: TOKEN, path: A, base: null, done: true, hash: sha(TEXT) });
      assert.deepStrictEqual([r.status, r.body], [409, { ok: false, error: "conflict" }]);
    });

    await t("/api/review：標記完成只動 review，取消時移除", async () => {
      let r = await req("POST", "/api/review", { token: TOKEN, path: A, base, done: true, hash: sha(TEXT) });
      assert.strictEqual(r.status, 200); base = r.body.updatedAt;
      assert.strictEqual(r.body.review.status, "done"); assert.strictEqual(r.body.review.hash, sha(TEXT));
      const s = readSide(A);
      assert.deepStrictEqual(s.review, r.body.review);
      assert.deepStrictEqual(s.annotations, [ann1]); assert.deepStrictEqual(s.extra, { keep: true });
      r = await req("POST", "/api/review", { token: TOKEN, path: A, base, done: false });
      assert.strictEqual(r.status, 200); base = r.body.updatedAt;
      assert.strictEqual(r.body.review, null);
      assert.strictEqual("review" in readSide(A), false);
    });

    await t("/api/save 不帶 review 時保留 review", async () => {
      let r = await req("POST", "/api/review", { token: TOKEN, path: A, base, done: true, hash: sha(TEXT) });
      base = r.body.updatedAt;
      r = await req("POST", "/api/save", { token: TOKEN, path: A, base, annotations: [] });
      assert.strictEqual(r.status, 200); base = r.body.updatedAt;
      assert.strictEqual(r.body.review.status, "done");
      assert.strictEqual(readSide(A).review.hash, sha(TEXT));
    });

    const B = path.join(DOCS, "b.md");
    await t("審閱紀錄檔壞掉：/api/file 回 sidecarError，存檔與標記都 409 corrupt 且不覆寫", async () => {
      fs.writeFileSync(B, "# B\n");
      const bad = "<<<<<<< HEAD\n{}\n=======\n{}\n>>>>>>> x\n";
      fs.writeFileSync(side(B), bad);
      const f = await req("GET", "/api/file" + q({ path: B }));
      assert.strictEqual(f.status, 200); assert.ok(f.body.sidecarError); assert.deepStrictEqual(f.body.annotations, []);
      const s = await req("POST", "/api/save", { token: TOKEN, path: B, base: null, annotations: [] });
      assert.strictEqual(s.status, 409); assert.strictEqual(s.body.error, "corrupt");
      const rv = await req("POST", "/api/review", { token: TOKEN, path: B, base: null, done: true, hash: sha("# B\n") });
      assert.strictEqual(rv.status, 409); assert.strictEqual(rv.body.error, "corrupt");
      assert.strictEqual(fs.readFileSync(side(B), "utf8"), bad);
    });

    await t("/api/sidebar：待審佇列與目前文件的指紋", async () => {
      let r = await req("POST", "/api/enqueue", { token: TOKEN, path: A });
      assert.deepStrictEqual(r.body, { ok: true });
      r = await req("GET", "/api/sidebar" + q({ current: A }));
      assert.strictEqual(r.status, 200);
      assert.deepStrictEqual(Object.keys(r.body).sort(), ["current", "favorites", "history", "ok", "pinned", "queue"]);
      assert.strictEqual(r.body.queue.length, 1);
      const it = r.body.queue[0];
      assert.strictEqual(it.path, A); assert.strictEqual(it.name, "a.md");
      assert.strictEqual(it.total, 0); assert.strictEqual(it.open, 0);
      assert.strictEqual(it.review.state, "done");
      assert.strictEqual(it.unread, true);                    // 推送晚於上次開檔 → 未讀
      assert.deepStrictEqual(r.body.current, { hash: sha(TEXT), updatedAt: base });
      await req("GET", "/api/file" + q({ path: A }));
      r = await req("GET", "/api/sidebar" + q({ current: A }));
      assert.strictEqual(r.body.queue[0].unread, false);       // 開過之後 → 已讀
      fs.writeFileSync(A, TEXT + "more\n");
      r = await req("GET", "/api/sidebar" + q({ current: A }));
      assert.strictEqual(r.body.queue[0].review.state, "stale");
      assert.strictEqual(r.body.current.hash, sha(TEXT + "more\n"));
      r = await req("POST", "/api/dequeue", { token: TOKEN, path: A });
      r = await req("GET", "/api/sidebar" + q({}));
      assert.strictEqual(r.body.queue.length, 0); assert.strictEqual(r.body.current, null);
    });

    await t("/api/locales、/api/locale", async () => {
      const ls = await req("GET", "/api/locales" + q({}));
      assert.ok(ls.body.locales.some(l => l.code === "en")); assert.ok(ls.body.locales.some(l => l.code === "zh-Hant"));
      const l = await req("GET", "/api/locale" + q({ code: "en" }));
      assert.strictEqual(l.body.code, "en"); assert.strictEqual(typeof l.body.strings, "object");
      assert.strictEqual((await req("GET", "/api/locale" + q({ code: "../x" }))).status, 404);
    });

    console.log(n + " tests passed");
  } finally {
    server.kill();
    try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch (_) {}
  }
})().catch(e => { console.error(e); try { server && server.kill(); } catch (_) {} process.exit(1); });

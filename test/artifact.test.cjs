// Artifact 模式的指令測試（推送包、--artifact-use、--artifact-pull、--artifact-import）。
// 在暫存的家目錄與暫存區跑真的指令；不碰伺服器、不開瀏覽器。node test/artifact.test.cjs（npm test 會跑）。
"use strict";
const assert = require("assert");
const fs = require("fs"), path = require("path"), os = require("os"), crypto = require("crypto");
const { spawnSync } = require("child_process");
const D = require("../reviewer-diff.js");
const S = require("../sidecar.cjs");

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), "mdr-artifact-test-"));
const HOME = path.join(ROOT, "home"), TMP = path.join(ROOT, "tmp"), DOCS = path.join(ROOT, "docs");
for (const d of [HOME, TMP, DOCS]) fs.mkdirSync(d, { recursive: true });
const ENV = Object.assign({}, process.env, { HOME, USERPROFILE: HOME, TEMP: TMP, TMP, TMPDIR: TMP, MDR_PORT: "1" });
const BIN = path.join(__dirname, "..", "bin", "md-reviewer.js");
const CONFIG = path.join(HOME, ".md-reviewer", "config.json");
const sha = s => crypto.createHash("sha256").update(s, "utf8").digest("hex");
const sum = (docId, v) => sha(D.sumText(docId, v));

function run(...args) {
  const r = spawnSync(process.execPath, [BIN, ...args], { env: ENV, encoding: "utf8", timeout: 20000 });
  let json = null; try { json = JSON.parse(r.stdout.trim()); } catch (_) {}
  return { code: r.status, out: r.stdout, err: r.stderr, json };
}
function setConfig(obj) { fs.mkdirSync(path.dirname(CONFIG), { recursive: true }); fs.writeFileSync(CONFIG, typeof obj === "string" ? obj : JSON.stringify(obj)); }
function doc(name, text, sidecar) {
  const p = path.join(DOCS, name);
  fs.writeFileSync(p, text);
  if (sidecar !== undefined) fs.writeFileSync(S.sidecarOf(p), typeof sidecar === "string" ? sidecar : JSON.stringify(sidecar, null, 2));
  return p;
}
const readSide = p => JSON.parse(fs.readFileSync(S.sidecarOf(p), "utf8"));
// 照頁面的算法做一筆修改紀錄
function change(docId, type, id, data, from) {
  const ch = { v: 1, type, data: data == null ? null : JSON.parse(JSON.stringify(data)), from };
  if (type === "annotation") ch.id = id;
  ch.sum = sum(docId, D.changeValue(ch));
  ch.fieldSums = {};
  for (const [k, v] of Object.entries(ch.data || {})) ch.fieldSums[k] = sum(docId, v);
  return ch;
}
const ver = (docId, type, id, data) => sum(docId, D.versionValue(type, id, data));
function exportFile(name, docId, changes) { const p = path.join(ROOT, name); fs.writeFileSync(p, JSON.stringify({ docId, changes })); return p; }

let n = 0;
function t(name, fn) { fn(); n++; console.log("ok -", name); }

const A1 = { id: "a1", line: 3, quote: "Para one", comment: "原本的意見", status: "open", kind: "see-comment", createdAt: "2026-12-01T00:00:00.000Z", context: { block: "Para one.", prev: null, next: null }, future: { keep: 1 } };
const A2 = { id: "a2", line: 5, quote: "two", comment: "", status: "open", kind: "explain-more", createdAt: "2026-12-02T00:00:00.000Z" };
const REVIEW = { status: "done", at: "2026-12-03T00:00:00.000Z", hash: "0".repeat(64) };

try {
  t("設定檔讀不懂：指令報錯退出，訊息有檔案路徑，不寫推送包", () => {
    setConfig("{ not json");
    const p = doc("x.md", "# x\n");
    const r = run(p);
    assert.strictEqual(r.code, 1);
    assert.ok(r.err.includes(CONFIG), r.err);
    assert.strictEqual(fs.existsSync(path.join(TMP, "md-reviewer-artifact")), false);
  });

  t("--artifact-use：沒有設定檔時建立；有 reviewIn 時保留", () => {
    fs.rmSync(CONFIG, { force: true });
    let r = run("--artifact-use", "slug-1", "https://claude.ai/artifact/one");
    assert.strictEqual(r.code, 0, r.err);
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(CONFIG, "utf8")), { artifact: { slug: "slug-1", url: "https://claude.ai/artifact/one" } });
    setConfig({ reviewIn: "artifact", other: 1 });
    r = run("--artifact-use", "slug-2", "https://claude.ai/artifact/two");
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(CONFIG, "utf8")), { reviewIn: "artifact", other: 1, artifact: { slug: "slug-2", url: "https://claude.ai/artifact/two" } });
    assert.strictEqual(run("--artifact-use", "s", "http://x").code, 1);
  });

  t("Artifact 模式、還沒設定 Artifact：仍寫推送包，next 說要先設定", () => {
    setConfig({ reviewIn: "artifact" });
    const p = doc("plain.md", "# Plain\n");
    const r = run(p);
    assert.strictEqual(r.code, 0, r.err);
    assert.strictEqual(r.json.mode, "artifact"); assert.strictEqual(r.json.slug, null);
    assert.ok(/not set up/.test(r.json.next));
    const b = JSON.parse(fs.readFileSync(r.json.bundle, "utf8"));
    assert.deepStrictEqual(b.sidecar, { annotations: [], generalComment: "", review: null });
  });

  let pushed;
  const TEXT = "# Doc\r\n\r\nPara one.\r\n\r\ntwo\r\n";
  const P = doc("doc.md", TEXT, { file: "doc.md", schema: 1, annotations: [A1, A2], review: REVIEW, extra: { keep: true }, updatedAt: "u0" });
  t("推送有既有註解的文件：推送包帶快照、印一行 JSON（record、next）", () => {
    setConfig({ reviewIn: "artifact", artifact: { slug: "slug-9", url: "https://claude.ai/artifact/nine" } });
    const r = run(P);
    assert.strictEqual(r.code, 0, r.err);
    assert.strictEqual(r.out.trim().split("\n").length, 1);
    const j = r.json; pushed = j;
    assert.deepStrictEqual(Object.keys(j).sort(), ["bundle", "cliVersion", "docId", "mode", "next", "record", "slug", "url"]);
    assert.ok(/^[0-9a-f]{16}$/.test(j.docId));
    assert.strictEqual(j.bundle, path.join(TMP, "md-reviewer-artifact", j.docId + ".json"));
    assert.ok(j.next.includes("upload_asset") && j.next.includes(j.bundle) && j.next.includes("docs/" + j.docId));
    const b = JSON.parse(fs.readFileSync(j.bundle, "utf8"));
    assert.deepStrictEqual(Object.keys(b).sort(), ["cliVersion", "docId", "format", "hash", "host", "name", "path", "sidecar", "text"]);
    assert.strictEqual(b.format, 1); assert.strictEqual(b.text, TEXT);
    assert.strictEqual(b.hash, S.hashOf(TEXT));                    // 跟伺服器同一個指紋函式
    assert.deepStrictEqual(b.sidecar, { annotations: [A1, A2], generalComment: "", review: REVIEW });
    assert.deepStrictEqual(Object.keys(j.record).sort(), ["hash", "host", "name", "path", "pushedAt"]);
    assert.strictEqual(j.record.hash, b.hash); assert.strictEqual(j.record.path, b.path);
  });

  t("同一份檔用不同大小寫的路徑推送，文件代號相同（Windows）", () => {
    if (process.platform !== "win32") return;
    const r = run(P.toUpperCase().replace(/\.MD$/, ".md"));
    assert.strictEqual(r.code, 0, r.err);
    assert.strictEqual(r.json.docId, pushed.docId);
  });

  t("審閱紀錄檔壞掉：拒絕推送、不寫推送包", () => {
    const p = doc("bad.md", "# Bad\n", "<<<<<<< HEAD\n{}\n");
    const r = run(p);
    assert.strictEqual(r.code, 1);
    assert.ok(/cannot be read/.test(r.err));
    assert.deepStrictEqual(fs.readdirSync(path.join(TMP, "md-reviewer-artifact")).filter(f => !f.endsWith(".export.json")).length, 2);   // 只有前兩份
  });

  t("不帶參數：印 Artifact 網址", () => {
    const r = run();
    assert.strictEqual(r.code, 0);
    assert.ok(r.out.includes("https://claude.ai/artifact/nine"));
  });

  t("--artifact-pull：Artifact 模式給集合與匯出檔；瀏覽器模式說照本機流程", () => {
    let r = run("--artifact-pull", P);
    assert.strictEqual(r.code, 0, r.err);
    assert.strictEqual(r.json.docId, pushed.docId);
    assert.strictEqual(r.json.collection, `docs/${pushed.docId}/changes`);
    assert.strictEqual(r.json.limit, 1000); assert.strictEqual(r.json.slug, "slug-9");
    assert.deepStrictEqual(r.json.template, { docId: pushed.docId, changes: [] });
    assert.ok(r.json.next.includes("--artifact-import"));
    setConfig({});
    r = run("--artifact-pull", P);
    assert.strictEqual(r.json.mode, "browser");
    setConfig({ reviewIn: "artifact", artifact: { slug: "slug-9", url: "https://claude.ai/artifact/nine" } });
  });

  const id = () => pushed.docId;
  t("匯入：新增一則、解決一則；其他註解與頂層欄位不變，結束碼 0", () => {
    const A1r = Object.assign({}, A1, { status: "resolved" });
    const A3 = { id: "a3", line: 5, quote: "two", comment: "新的", status: "open", kind: "delete-text", createdAt: "2026-12-10T00:00:00.000Z" };
    const ex = exportFile("ex1.json", id(), [change(id(), "annotation", "a3", A3, null), change(id(), "annotation", "a1", A1r, ver(id(), "annotation", "a1", A1))]);
    const r = run("--artifact-import", P, ex);
    assert.strictEqual(r.code, 0, r.err + r.out);
    assert.deepStrictEqual(r.json.applied.length, 2); assert.strictEqual(r.json.written, true);
    const s = readSide(P);
    assert.deepStrictEqual(s.annotations, [A1r, A2, A3]);
    assert.deepStrictEqual(s.review, REVIEW); assert.deepStrictEqual(s.extra, { keep: true });
    assert.strictEqual(s.file, "doc.md"); assert.strictEqual(s.schema, 1); assert.notStrictEqual(s.updatedAt, "u0");
  });

  t("同一個匯出檔再匯入：全部算已套用，檔案不動", () => {
    const before = fs.readFileSync(S.sidecarOf(P), "utf8");
    const r = run("--artifact-import", P, path.join(ROOT, "ex1.json"));
    assert.strictEqual(r.code, 0);
    assert.strictEqual(r.json.alreadyApplied.length, 2); assert.strictEqual(r.json.written, false);
    assert.strictEqual(fs.readFileSync(S.sidecarOf(P), "utf8"), before);
  });

  t("沒有任何修改：檔案不動", () => {
    const before = fs.readFileSync(S.sidecarOf(P), "utf8");
    const r = run("--artifact-import", P, exportFile("ex0.json", id(), []));
    assert.strictEqual(r.code, 0); assert.strictEqual(r.json.written, false);
    assert.strictEqual(fs.readFileSync(S.sidecarOf(P), "utf8"), before);
  });

  t("抄錯一個字：那筆跳過並指出欄位，其他照常套用，結束碼 2", () => {
    const cur = readSide(P).annotations;
    const a2new = Object.assign({}, A2, { comment: "請多解釋" });
    const good = change(id(), "general", null, { text: "整體不錯" }, ver(id(), "general", null, { text: "" }));
    const bad = change(id(), "annotation", "a2", a2new, ver(id(), "annotation", "a2", cur[1]));
    bad.data.comment = "請多解譯";
    const r = run("--artifact-import", P, exportFile("ex2.json", id(), [bad, good]));
    assert.strictEqual(r.code, 2);
    assert.deepStrictEqual(r.json.transcriptionErrors.map(e => e.fields), [["comment"]]);
    assert.deepStrictEqual(r.json.applied, ["general"]);
    assert.strictEqual(readSide(P).generalComment, "整體不錯");
    assert.strictEqual(readSide(P).annotations[1].comment, "");
    assert.ok(r.json.next.includes("Transcription"));
  });

  t("推送後別處也改了同一則：衝突不套用；--take 後套用", () => {
    // 模擬本機審閱器在推送後改了 a2
    const s = readSide(P); const snapA2 = s.annotations[1];
    s.annotations[1] = Object.assign({}, snapA2, { comment: "本機改的" });
    const [code, body] = S.writeSidecar(P, s.updatedAt, { annotations: s.annotations });
    assert.strictEqual(code, 200, JSON.stringify(body));
    const fromArtifact = Object.assign({}, snapA2, { status: "resolved" });
    const ch = change(id(), "annotation", "a2", fromArtifact, ver(id(), "annotation", "a2", snapA2));
    let r = run("--artifact-import", P, exportFile("ex3.json", id(), [ch]));
    assert.strictEqual(r.code, 2);
    assert.strictEqual(r.json.conflicts.length, 1);
    assert.strictEqual(r.json.conflicts[0].sidecar.comment, "本機改的");
    assert.strictEqual(r.json.conflicts[0].artifact.status, "resolved");
    assert.strictEqual(readSide(P).annotations[1].comment, "本機改的");
    r = run("--artifact-import", P, path.join(ROOT, "ex3.json"), "--take", r.json.conflicts[0].key);
    assert.strictEqual(r.code, 0, r.out);
    assert.deepStrictEqual(readSide(P).annotations[1], fromArtifact);
  });

  t("刪除註解、取消完成、清空其它意見", () => {
    const s = readSide(P);
    const r = run("--artifact-import", P, exportFile("ex4.json", id(), [
      change(id(), "annotation", "a3", null, ver(id(), "annotation", "a3", s.annotations[2])),
      change(id(), "review", null, null, ver(id(), "review", null, REVIEW)),
      change(id(), "general", null, { text: "   " }, ver(id(), "general", null, { text: "整體不錯" })),
    ]));
    assert.strictEqual(r.code, 0, r.out);
    const after = readSide(P);
    assert.deepStrictEqual(after.annotations.map(a => a.id), ["a1", "a2"]);
    assert.strictEqual("review" in after, false); assert.strictEqual("generalComment" in after, false);
    assert.deepStrictEqual(after.extra, { keep: true });
  });

  t("在頁面標記完成：照三方比對寫入，指紋是推送版本，不比對磁碟", () => {
    fs.writeFileSync(P, TEXT + "changed after review\n");
    const rec = { status: "done", at: "2026-12-11T00:00:00.000Z", hash: S.hashOf(TEXT) };
    const r = run("--artifact-import", P, exportFile("ex5.json", id(), [change(id(), "review", null, rec, ver(id(), "review", null, null))]));
    assert.strictEqual(r.code, 0, r.out);
    assert.deepStrictEqual(readSide(P).review, rec);
  });

  t("文件代號不符或審閱紀錄檔壞掉（含 --take）：整批拒絕、不寫", () => {
    const before = fs.readFileSync(S.sidecarOf(P), "utf8");
    let r = run("--artifact-import", P, exportFile("ex6.json", "0000000000000000", []));
    assert.strictEqual(r.code, 1); assert.ok(/nothing was imported/.test(r.err));
    assert.strictEqual(fs.readFileSync(S.sidecarOf(P), "utf8"), before);
    const B = doc("broken.md", "# B\n", "not json");
    const bid = run("--artifact-pull", B).json.docId;
    const ch = change(bid, "general", null, { text: "x" }, ver(bid, "general", null, { text: "" }));
    r = run("--artifact-import", B, exportFile("ex7.json", bid, [ch]), "--take", "general");
    assert.strictEqual(r.code, 1);
    assert.strictEqual(fs.readFileSync(S.sidecarOf(B), "utf8"), "not json");
  });

  t("審閱紀錄檔裡同一個 id 出現兩次：算衝突", () => {
    const Q = doc("dup.md", "# D\n", { annotations: [A2, A2], updatedAt: "u" });
    const qid = run("--artifact-pull", Q).json.docId;
    const ch = change(qid, "annotation", "a2", Object.assign({}, A2, { status: "resolved" }), ver(qid, "annotation", "a2", A2));
    const r = run("--artifact-import", Q, exportFile("ex8.json", qid, [ch]), "--take", ch.type === "annotation" ? "a-" + sha("a2").slice(0, 32) : "");
    assert.strictEqual(r.code, 2);
    assert.ok(/more than once/.test(r.json.conflicts[0].reason));
  });

  t("審閱紀錄檔不存在時，匯入會建立它", () => {
    const N = doc("new.md", "# N\n");
    const nid = run("--artifact-pull", N).json.docId;
    const A = { id: "n1", line: 1, quote: "N", comment: null, status: "open", kind: "agree", createdAt: "2026-12-11T00:00:00.000Z" };
    const r = run("--artifact-import", N, exportFile("ex9.json", nid, [change(nid, "annotation", "n1", A, null)]));
    assert.strictEqual(r.code, 0, r.out);
    const s = readSide(N);
    assert.deepStrictEqual(s.annotations, [Object.assign({}, A, { comment: "" })]);
    assert.strictEqual(s.file, "new.md"); assert.strictEqual(s.schema, 1); assert.ok(s.updatedAt);
  });

  t("--artifact-page：由 reviewer.html 產生 index.html、複製頁面檔與語系、寫入版本；不含 vendor", () => {
    const out = path.join(ROOT, "page");
    const r = run("--artifact-page", out);
    assert.strictEqual(r.code, 0, r.err);
    const pkg = require("../package.json");
    const src = fs.readFileSync(path.join(__dirname, "..", "reviewer.html"), "utf8");
    const html = fs.readFileSync(path.join(out, "index.html"), "utf8");
    const tags = s => (s.match(/<[a-z][^>]*>/gi) || []).filter(x => !/^<(script|body)\b/i.test(x));
    assert.deepStrictEqual(tags(html), tags(src), "除了 script 與 body，元素一個都不能少");
    assert.match(html, /<body[^>]*class="mdr-artifact"/);
    const order = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
    assert.deepStrictEqual(order, ["reviewer-diff.js", "reviewer-artifact.js", "reviewer.js"]);
    for (const f of ["reviewer.css", "reviewer.js", "reviewer-diff.js"])
      assert.strictEqual(fs.readFileSync(path.join(out, f), "utf8"), fs.readFileSync(path.join(__dirname, "..", f), "utf8"), f + " 要原樣複製");
    const art = fs.readFileSync(path.join(out, "reviewer-artifact.js"), "utf8");
    assert.ok(!art.includes("__MDR_VERSION__") && art.includes(`const VERSION = "${pkg.version}"`));
    const codes = fs.readdirSync(path.join(__dirname, "..", "locales")).filter(f => /^[A-Za-z][\w-]*\.json$/.test(f)).map(f => f.slice(0, -5)).sort();
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(out, "locales", "_index.json"), "utf8")).map(l => l.code), codes);
    assert.ok(!fs.existsSync(path.join(out, "vendor")));
    assert.deepStrictEqual(r.json.files.slice().sort(), fs.readdirSync(out, { recursive: true }).filter(f => !fs.statSync(path.join(out, f)).isDirectory()).map(f => f.split(path.sep).join("/")).sort());
  });

  console.log(n + " tests passed");
} finally {
  fs.rmSync(ROOT, { recursive: true, force: true });
}

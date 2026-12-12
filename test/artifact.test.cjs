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
const SLUG = "0f1e2d3c-4b5a-6978-8a9b-0c1d2e3f4a5b", SLUG2 = "1a2b3c4d-5e6f-4a1b-8c2d-3e4f5a6b7c8d";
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
    let r = run("--artifact-use", SLUG, "https://claude.ai/artifact/one");
    assert.strictEqual(r.code, 0, r.err);
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(CONFIG, "utf8")), { artifact: { slug: SLUG, url: "https://claude.ai/artifact/one" } });
    setConfig({ reviewIn: "artifact", other: 1 });
    r = run("--artifact-use", SLUG2, "https://claude.ai/artifact/two");
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(CONFIG, "utf8")), { reviewIn: "artifact", other: 1, artifact: { slug: SLUG2, url: "https://claude.ai/artifact/two" } });
    assert.strictEqual(run("--artifact-use", SLUG, "http://x").code, 1);
    const before = fs.readFileSync(CONFIG, "utf8");
    for (const bad of ["../other", "slug-1", SLUG + "x", SLUG.replace(/-/g, "")]) {
      r = run("--artifact-use", bad, "https://claude.ai/artifact/x");
      assert.strictEqual(r.code, 1, bad); assert.ok(/not an Artifact slug/.test(r.err), r.err);
    }
    assert.strictEqual(fs.readFileSync(CONFIG, "utf8"), before);
  });

  t("Artifact 模式、還沒設定 Artifact：仍寫推送包，next 說要先設定", () => {
    setConfig({ reviewIn: "artifact" });
    const p = doc("plain.md", "# Plain\n");
    const r = run(p);
    assert.strictEqual(r.code, 0, r.err);
    assert.strictEqual(r.json.mode, "artifact"); assert.strictEqual(r.json.slug, null);
    assert.ok(/not set up/.test(r.json.next));
    assert.ok(/Claude desktop app session/.test(r.json.next) && /do not set it up from this session/.test(r.json.next), r.json.next);   // 只有內建工具的 session 不做初次設定
    const b = JSON.parse(fs.readFileSync(r.json.bundle, "utf8"));
    assert.deepStrictEqual(b.sidecar, { annotations: [], generalComment: "", review: null });
  });

  let pushed;
  const TEXT = "# Doc\r\n\r\nPara one.\r\n\r\ntwo\r\n";
  const P = doc("doc.md", TEXT, { file: "doc.md", schema: 1, annotations: [A1, A2], review: REVIEW, extra: { keep: true }, updatedAt: "u0" });
  t("推送有既有註解的文件：推送包帶快照、印一行 JSON（record、next）", () => {
    setConfig({ reviewIn: "artifact", artifact: { slug: SLUG, url: "https://claude.ai/artifact/nine" } });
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
    // 兩條路線與「兩組都沒有」都寫進 next，路線 B 的值都填好
    assert.ok(j.next.includes("A) If the claude-artifacts tools") && j.next.includes("B) Otherwise, if the built-in Artifact tool") && j.next.includes("If neither is listed"));
    assert.ok(j.next.includes(`url "https://claude.ai/code/artifact/${SLUG}"`), j.next);
    assert.ok(j.next.includes(`file_path "${j.bundle}"`) && j.next.includes(`doc_id "${j.docId}"`));
    assert.ok(j.next.includes(`later than "${j.record.pushedAt}"`) && j.next.includes(`hash is not "${j.record.hash}"`));
    assert.ok(j.next.includes("not in a subagent") && j.next.includes("do not open a browser"));
    assert.ok(j.next.includes("one call at a time, each only after the previous result"));   // 寫後再讀不能跟寫入平行（2026-12-12 實測 agent 會平行呼叫）
    assert.ok(j.next.includes("https://claude.ai/artifact/nine"));   // 給使用者看的仍是設定檔的網址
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
    assert.strictEqual(r.json.limit, 1000); assert.strictEqual(r.json.slug, SLUG);
    assert.deepStrictEqual(r.json.template, { docId: pushed.docId, changes: [] });
    assert.ok(r.json.next.includes("--artifact-import"));
    // 讀回資料夾：工作資料夾裡的 <docId>.pull，只有標記檔
    assert.strictEqual(r.json.dir, path.join(TMP, "md-reviewer-artifact", pushed.docId + ".pull"));
    assert.deepStrictEqual(fs.readdirSync(r.json.dir), ["md-reviewer-pull.json"]);
    const mk = JSON.parse(fs.readFileSync(path.join(r.json.dir, "md-reviewer-pull.json"), "utf8"));
    assert.strictEqual(mk.docId, pushed.docId); assert.ok(!isNaN(Date.parse(mk.createdAt)));
    assert.ok(r.json.next.includes(`out_dir "${r.json.dir}"`) && r.json.next.includes(`"${r.json.dir}" --expect <that count>`), r.json.next);
    assert.ok(r.json.next.includes(`url "https://claude.ai/code/artifact/${SLUG}"`) && r.json.next.includes("next_cursor"));
    setConfig({});
    r = run("--artifact-pull", P);
    assert.strictEqual(r.json.mode, "browser"); assert.strictEqual(r.json.dir, undefined);
    setConfig({ reviewIn: "artifact", artifact: { slug: SLUG, url: "https://claude.ai/artifact/nine" } });
  });

  t("--artifact-pull 再跑一次：上次存的檔案被清掉，只剩標記檔", () => {
    const dir = run("--artifact-pull", P).json.dir;
    fs.mkdirSync(path.join(dir, "docs", pushed.docId, "changes"), { recursive: true });
    fs.writeFileSync(path.join(dir, "docs", pushed.docId, "changes", "general.json"), "{}");
    const r = run("--artifact-pull", P);
    assert.strictEqual(r.code, 0, r.err);
    assert.deepStrictEqual(fs.readdirSync(dir), ["md-reviewer-pull.json"]);
  });

  t("讀回資料夾被換成 junction：只移除連結，目標資料夾不動", () => {
    const dir = run("--artifact-pull", P).json.dir;
    const target = path.join(ROOT, "junction-target");
    fs.mkdirSync(target, { recursive: true });
    fs.writeFileSync(path.join(target, "keep.txt"), "keep");
    fs.rmSync(dir, { recursive: true });
    fs.symlinkSync(target, dir, "junction");
    const r = run("--artifact-pull", P);
    assert.strictEqual(r.code, 0, r.err);
    assert.strictEqual(fs.readFileSync(path.join(target, "keep.txt"), "utf8"), "keep");
    assert.strictEqual(fs.lstatSync(dir).isSymbolicLink(), false);
    assert.deepStrictEqual(fs.readdirSync(dir), ["md-reviewer-pull.json"]);
  });

  t("--artifact-pull：Artifact 模式但還沒設定 slug，不建讀回資料夾", () => {
    setConfig({ reviewIn: "artifact" });
    const p = doc("nopull.md", "# N\n");
    const r = run("--artifact-pull", p);
    assert.strictEqual(r.code, 0, r.err);
    assert.strictEqual(r.json.dir, undefined); assert.ok(/as usual/.test(r.json.next));
    assert.strictEqual(fs.existsSync(path.join(TMP, "md-reviewer-artifact", r.json.docId + ".pull")), false);
    setConfig({ reviewIn: "artifact", artifact: { slug: SLUG, url: "https://claude.ai/artifact/nine" } });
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

  // ── 讀回資料夾（路線 B）──
  // 照內建工具 out_dir 的存法：<dir>/docs/<docId>/changes/<名稱>.json，內容是排版過的修改紀錄
  const keyName = ch => (ch.type === "annotation" ? "a-" + sha(ch.id).slice(0, 32) : ch.type);
  function pullFolder(p, changes, names) {
    const r = run("--artifact-pull", p);
    assert.strictEqual(r.code, 0, r.err);
    const cd = path.join(r.json.dir, "docs", r.json.docId, "changes");
    if (changes.length) fs.mkdirSync(cd, { recursive: true });
    changes.forEach((ch, i) => fs.writeFileSync(path.join(cd, ((names && names[i]) || keyName(ch)) + ".json"), JSON.stringify(ch, null, 2)));
    return { dir: r.json.dir, docId: r.json.docId, cd };
  }
  const F = doc("folder.md", "# F\n\nPara one.\n", { annotations: [A1, A2], updatedAt: "f0" });
  const fid = () => run("--artifact-pull", F).json.docId;

  t("從讀回資料夾匯入：結果跟匯出檔相同，輸出 source、dir、read；檔案開頭有 BOM 也讀得懂", () => {
    const d = fid();
    const A1r = Object.assign({}, A1, { status: "resolved" });
    const A3 = { id: "a3", line: 3, quote: "Para", comment: "資料夾來的", status: "open", kind: "explain-more", createdAt: "2026-12-12T00:00:00.000Z" };
    const g = change(d, "general", null, { text: "整體" }, ver(d, "general", null, { text: "" }));
    const { dir, cd } = pullFolder(F, [change(d, "annotation", "a1", A1r, ver(d, "annotation", "a1", A1)), change(d, "annotation", "a3", A3, null), g]);
    fs.writeFileSync(path.join(cd, "general.json"), "\ufeff" + JSON.stringify(g, null, 2));
    const r = run("--artifact-import", F, dir, "--expect", "3");
    assert.strictEqual(r.code, 0, r.err + r.out);
    assert.strictEqual(r.json.source, "folder"); assert.strictEqual(r.json.dir, dir); assert.strictEqual(r.json.read, 3);
    assert.deepStrictEqual(r.json.integrityErrors, []); assert.strictEqual("transcriptionErrors" in r.json, false);
    assert.strictEqual(r.json.applied.length, 3);
    const s = readSide(F);
    assert.deepStrictEqual(s.annotations, [A1r, A2, A3]); assert.strictEqual(s.generalComment, "整體");
    // 同一個資料夾再匯入：全部已套用
    const again = run("--artifact-import", F, dir, "--expect", "3");
    assert.strictEqual(again.code, 0); assert.strictEqual(again.json.alreadyApplied.length, 3); assert.strictEqual(again.json.written, false);
  });

  t("讀完後又跑一次 pull：資料夾裡的檔案數比 --expect 少，整批拒絕、不寫", () => {
    const d = fid();
    const before = fs.readFileSync(S.sidecarOf(F), "utf8");
    const { dir } = pullFolder(F, [change(d, "general", null, { text: "x" }, ver(d, "general", null, { text: "整體" }))]);
    run("--artifact-pull", F);
    const r = run("--artifact-import", F, dir, "--expect", "1");
    assert.strictEqual(r.code, 1); assert.ok(/holds 0 change files, but the read listed 1/.test(r.err), r.err);
    assert.strictEqual(fs.readFileSync(S.sidecarOf(F), "utf8"), before);
  });

  t("集合是空的（沒有 docs 子資料夾）：--expect 0 結束碼 0，檔案不動", () => {
    const before = fs.readFileSync(S.sidecarOf(F), "utf8");
    const { dir } = pullFolder(F, []);
    const r = run("--artifact-import", F, dir, "--expect", "0");
    assert.strictEqual(r.code, 0, r.err); assert.strictEqual(r.json.read, 0); assert.strictEqual(r.json.written, false);
    assert.strictEqual(fs.readFileSync(S.sidecarOf(F), "utf8"), before);
  });

  t("--expect：資料夾沒帶或不是整數就拒絕；匯出檔帶了也拒絕", () => {
    const { dir } = pullFolder(F, []);
    for (const extra of [[], ["--expect", "-1"], ["--expect", "two"]]) {
      const r = run("--artifact-import", F, dir, ...extra);
      assert.strictEqual(r.code, 1, extra.join(" ")); assert.ok(/needs --expect/.test(r.err), r.err);
    }
    const r = run("--artifact-import", F, exportFile("exf.json", fid(), []), "--expect", "0");
    assert.strictEqual(r.code, 1); assert.ok(/only for a pull folder/.test(r.err));
  });

  t("不是 pull 建的資料夾、或是別份文件的讀回資料夾：拒絕", () => {
    const d = fid();
    const before = fs.readFileSync(S.sidecarOf(F), "utf8");
    const fake = path.join(ROOT, "fake-pull"), cd = path.join(fake, "docs", d, "changes");
    fs.mkdirSync(cd, { recursive: true });
    fs.writeFileSync(path.join(cd, "general.json"), JSON.stringify(change(d, "general", null, { text: "y" }, ver(d, "general", null, { text: "整體" }))));
    let r = run("--artifact-import", F, fake, "--expect", "1");
    assert.strictEqual(r.code, 1); assert.ok(/not a pull folder/.test(r.err), r.err);
    const other = run("--artifact-pull", P).json.dir;   // 別份文件（doc.md）的讀回資料夾
    r = run("--artifact-import", F, other, "--expect", "0");
    assert.strictEqual(r.code, 1); assert.ok(/is for document/.test(r.err), r.err);
    assert.strictEqual(fs.readFileSync(S.sidecarOf(F), "utf8"), before);
  });

  t("讀回資料夾裡混進子資料夾、連結、不是 .json 的檔、超過 1 MiB 的檔或讀不懂的 JSON：拒絕", () => {
    const d = fid();
    const before = fs.readFileSync(S.sidecarOf(F), "utf8");
    const g = change(d, "general", null, { text: "z" }, ver(d, "general", null, { text: "整體" }));
    const cases = [
      [cd => fs.mkdirSync(path.join(cd, "sub.json")), /not a change file/],
      [cd => fs.symlinkSync(path.join(ROOT, "junction-target"), path.join(cd, "link.json"), "junction"), /not a change file/],
      [cd => fs.writeFileSync(path.join(cd, "notes.txt"), "x"), /not a change file/],
      [cd => fs.writeFileSync(path.join(cd, "review.json"), "x".repeat(1024 * 1024 + 1)), /larger than 1 MiB/],
      [cd => fs.writeFileSync(path.join(cd, "review.json"), "{ not json"), /not valid JSON/],
    ];
    for (const [add, re] of cases) {
      const { dir, cd } = pullFolder(F, [g]);
      add(cd);
      const r = run("--artifact-import", F, dir, "--expect", "2");
      assert.strictEqual(r.code, 1, String(re)); assert.ok(re.test(r.err), r.err);
    }
    assert.strictEqual(fs.readFileSync(S.sidecarOf(F), "utf8"), before);
  });

  t("讀回資料夾的檔案被改了一個字：完整性錯誤，回報檔名與欄位，其他照常套用，next 說不要改檔", () => {
    const d = fid();
    const cur = readSide(F).annotations;
    const bad = change(d, "annotation", "a2", Object.assign({}, A2, { comment: "請多解釋" }), ver(d, "annotation", "a2", cur[1]));
    bad.data.comment = "請多解譯";
    const good = change(d, "general", null, { text: "第二輪" }, ver(d, "general", null, { text: "整體" }));
    const { dir } = pullFolder(F, [bad, good]);
    const r = run("--artifact-import", F, dir, "--expect", "2");
    assert.strictEqual(r.code, 2, r.err);
    assert.deepStrictEqual(r.json.integrityErrors, [{ key: keyName(bad), file: keyName(bad) + ".json", fields: ["comment"] }]);
    assert.deepStrictEqual(r.json.applied, ["general"]);
    assert.ok(r.json.next.includes("Integrity errors: do not modify the files") && r.json.next.includes("--artifact-pull"), r.json.next);
    assert.strictEqual(readSide(F).annotations[1].comment, A2.comment);
  });

  t("檔名不是鍵、或檔名跟內容的鍵不符：完整性錯誤", () => {
    const d = fid();
    const g = change(d, "general", null, { text: "第三輪" }, ver(d, "general", null, { text: "第二輪" }));
    const { dir } = pullFolder(F, [g, g], ["zzz", "review"]);
    const r = run("--artifact-import", F, dir, "--expect", "2");
    assert.strictEqual(r.code, 2, r.err);
    assert.deepStrictEqual(r.json.integrityErrors.map(e => [e.file, e.note]), [["review.json", "the file name is not this change's key"], ["zzz.json", "the file name is not a change key"]]);
    assert.strictEqual(readSide(F).generalComment, "第二輪");
  });

  t("資料夾模式的衝突：next 寫內建工具的 write_db delete 與集合", () => {
    const d = fid();
    const ch = change(d, "general", null, { text: "別處" }, ver(d, "general", null, { text: "很舊的版本" }));
    const { dir } = pullFolder(F, [ch]);
    const r = run("--artifact-import", F, dir, "--expect", "1");
    assert.strictEqual(r.code, 2); assert.strictEqual(r.json.conflicts.length, 1);
    assert.ok(r.json.next.includes(`db_op "delete", collection "docs/${d}/changes"`), r.json.next);
  });

  t("格式版本不是 1 的修改紀錄：算無效紀錄，其他照常，結束碼 2", () => {
    const d = fid();
    const v2 = change(d, "general", null, { text: "未來版本" }, ver(d, "general", null, { text: "第二輪" }));
    v2.v = 2;
    const r = run("--artifact-import", F, exportFile("exv.json", d, [v2]));
    assert.strictEqual(r.code, 2, r.err);
    assert.deepStrictEqual(r.json.transcriptionErrors, [{ key: null, index: 0, fields: ["v"], note: "not a change record of version 1" }]);
    assert.strictEqual(readSide(F).generalComment, "第二輪");
  });

  t("審閱完成紀錄的形狀不對：算無效紀錄，審閱紀錄檔的 review 不變", () => {
    const d = fid();
    const shapes = [
      Object.assign({}, REVIEW, { extra: 1 }),
      Object.assign({}, REVIEW, { status: "approved" }),
      Object.assign({}, REVIEW, { hash: "XYZ" }),
      "done",
    ];
    for (const data of shapes) {
      const ch = change(d, "review", null, data, ver(d, "review", null, null));
      if (typeof data === "string") { ch.data = data; ch.sum = sum(d, D.changeValue(ch)); }
      const r = run("--artifact-import", F, exportFile("exr.json", d, [ch]));
      assert.strictEqual(r.code, 2, JSON.stringify(data));
      assert.strictEqual(r.json.transcriptionErrors[0].note, "not a review-complete record");
      assert.strictEqual("review" in readSide(F), false);
    }
  });

  t("Linux／macOS：工作資料夾新建是 0700、權限開給別人就改回 0700、是連結就拒絕", () => {
    if (process.platform === "win32") return;   // Windows 的暫存資料夾是使用者自己的，不檢查
    const T2 = path.join(ROOT, "tmp2"); fs.mkdirSync(T2);
    const env2 = Object.assign({}, ENV, { TEMP: T2, TMP: T2, TMPDIR: T2 });
    const run2 = (...a) => spawnSync(process.execPath, [BIN, ...a], { env: env2, encoding: "utf8", timeout: 20000 });
    const wd = path.join(T2, "md-reviewer-artifact");
    let r = run2(P);
    assert.strictEqual(r.status, 0, r.stderr); assert.strictEqual(fs.statSync(wd).mode & 0o777, 0o700);
    fs.chmodSync(wd, 0o755);
    r = run2(P);
    assert.strictEqual(r.status, 0, r.stderr); assert.strictEqual(fs.statSync(wd).mode & 0o777, 0o700);
    fs.rmSync(wd, { recursive: true });
    const elsewhere = path.join(ROOT, "elsewhere"); fs.mkdirSync(elsewhere);
    fs.symlinkSync(elsewhere, wd, "dir");
    r = run2("--artifact-pull", P);
    assert.strictEqual(r.status, 1); assert.ok(/link or not a folder/.test(r.stderr), r.stderr);
    assert.deepStrictEqual(fs.readdirSync(elsewhere), []);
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

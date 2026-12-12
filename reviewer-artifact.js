// MD Reviewer 的 Artifact 版資料來源（只在 claude.ai Artifact 頁面載入，排在 reviewer.js 之前）。
// 設定 window.MDRApi，回應格式跟本機 server.cjs 的 /api/* 一樣，reviewer.js 不必知道資料在哪裡。
//
// 資料放在哪（見 openspec/changes/artifact-review/design.md 決策 3、4、10）：
// - 推送包：AI 用 upload_asset 上傳的 JSON 附件，頁面用 /_blob/<id> 讀。
// - docs/<docId>：文件紀錄（名稱、路徑、電腦、指紋、推送時間、附件代號），只由 AI 寫。
// - docs/<docId>/changes/<key>：在這個頁面上做的修改，只由頁面寫；AI 讀回後用 md-reviewer --artifact-import 搬回審閱紀錄檔。
// 畫面上的內容＝推送包的快照，疊上這些修改。
(function(){
"use strict";
const VERSION = "__MDR_VERSION__";                // md-reviewer --artifact-page 換成套件版本
const D = window.MDRDiff;
const MERMAID = {                                  // 跟 vendor/mermaid.min.js 同一版；integrity 讓瀏覽器確認檔案沒被竄改
  src: "https://cdn.jsdelivr.net/npm/mermaid@10.9.6/dist/mermaid.min.js",
  integrity: "sha384-qX9VvWkP79m/O121ZE6sOYp0nf/pldQgtvWDbkpzi+3mUo4Wn4Ix4cFzNPay3VaB",
};
const LIMIT = 1000;                                // 一次讀取的上限（平台上限）
function tr(k, v){                                 // reviewer.js 的 t()；語系還沒載入（回傳鍵名）時給空字串
  if (typeof window.t !== "function") return "";
  const s = window.t(k, v); return s === k ? "" : s;
}
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");

/* ───────────── 檢查碼（決策 5）：SHA-256(docId + 換行 + canonicalJSON(值)) ───────────── */
async function sumOf(docId, value){
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(D.sumText(docId, value)));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function keyOf(type, id){ return type === "annotation" ? "a-" + (await sha256(String(id))).slice(0, 32) : type; }
async function sha256(s){
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}
const plain = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)));          // 等同資料庫實際存下的樣子
const strip = a => { const o = Object.assign({}, a); delete o.line; delete o.context; return o; };   // 重新定位會改的欄位不算修改
const sameAnn = (a, b) => D.canonicalJSON(strip(a)) === D.canonicalJSON(strip(b));
const blank = s => (typeof s === "string" && s.trim() ? s : "");

/* ───────────── 版本比較（語意化版本，不用字串比較） ───────────── */
function newer(a, b){                              // a 比 b 新？
  const p = v => String(v || "").split("-")[0].split(".").map(n => parseInt(n, 10) || 0);
  const x = p(a), y = p(b);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}

/* ───────────── 資料庫與附件 ───────────── */
let db = null, assets = null, dbState = "waiting", dbError = "";
const docs = new Map();                            // docId → 文件紀錄
let docsConfirmed = false, docsWaiters = [];
const ready = (async () => {
  try {
    if (!window.claude || typeof window.claude.use !== "function") throw { code: "no claude.ai runtime" };
    db = await window.claude.use("db");
    if (!db) throw { code: "not_granted" };
    try { assets = await window.claude.use("assets"); } catch (_) { assets = null; }
    db.collection("docs").limit(LIMIT).onSnapshot(snap => {
      docs.clear();
      for (const d of snap.docs) { const v = d.data(); if (v) docs.set(d.id, v); }
      if (!snap.metadata.fromCache && !docsConfirmed) { docsConfirmed = true; docsWaiters.splice(0).forEach(f => f()); }
      renderBar();
    }, e => { setDb("unavailable", e); });
    setDb("ready");
  } catch (e) { setDb("unavailable", e); }
})();
function setDb(s, e){
  dbState = s; dbError = e ? (e.code || e.message || String(e)) : "";
  if (s === "unavailable") { docsConfirmed = true; docsWaiters.splice(0).forEach(f => f()); }
  renderBar();
}
function waitDocs(ms){                             // 等到文件清單是資料庫確認過的（不是快取），最多 ms
  if (docsConfirmed) return Promise.resolve();
  return new Promise(res => { docsWaiters.push(res); setTimeout(res, ms); });
}
const errText = e => (e && e.code === "quota_exceeded") ? tr("artifact.quota") : (e && (e.code || e.message)) || String(e);

/* ───────────── 目前開著的文件 ───────────── */
// cur.base：自己的基準＝開檔時組出的內容，加上自己後來寫出的修改（存檔只跟它比，決策 4）
// cur.changes：資料庫裡這份文件的修改（key → 修改）；cur.mine：自己寫過的 sum 與刪過的 key（分辨外部變更）
let cur = null, clock = 0;
const versionOf = c => "artifact-" + c.version;    // 合成版本號：模擬伺服器的 updatedAt（決策 10）
const changesPath = docId => "docs/" + docId + "/changes";

function snapItem(bundle, ch){                     // 推送包快照裡跟這筆修改同一項的值；沒有時 undefined
  const s = bundle.sidecar || {};
  if (ch.type === "annotation") return (s.annotations || []).find(a => a && a.id === ch.id);
  if (ch.type === "general") return { text: typeof s.generalComment === "string" ? s.generalComment : "" };
  return s.review && typeof s.review === "object" ? s.review : null;
}
function inSnapshot(bundle, ch){                   // 這筆修改是否已經包含在推送包裡（＝已匯入、重推過）
  const v = snapItem(bundle, ch);
  if (ch.type === "annotation") return ch.data === null ? !v : !!v && sameAnn(D.foldSpaces(D.annToSave(ch.data)), D.foldSpaces(v));   // 修改寫入時換過特殊空白
  if (ch.type === "general") return blank(D.foldSpaces(v.text)) === blank(D.foldSpaces(ch.data && ch.data.text));
  return D.canonicalJSON(v) === D.canonicalJSON(ch.data == null ? null : ch.data);
}
function overlay(bundle, changes){                 // 快照疊上修改 → 畫面內容
  const s = bundle.sidecar || {};
  let anns = (Array.isArray(s.annotations) ? s.annotations : []).map(a => a);
  let general = typeof s.generalComment === "string" ? s.generalComment : "";
  let review = s.review && typeof s.review === "object" ? s.review : null;
  const added = [];
  for (const ch of changes.values()) {
    if (ch.type === "annotation") {
      const i = anns.findIndex(a => a && a.id === ch.id);
      if (ch.data === null) { if (i >= 0) anns.splice(i, 1); }
      else if (i >= 0) anns[i] = ch.data;
      else added.push(ch.data);
    } else if (ch.type === "general") general = ch.data && typeof ch.data.text === "string" ? ch.data.text : "";
    else if (ch.type === "review") review = ch.data || null;
  }
  added.sort((x, y) => { const a = String(x.createdAt || "\uffff"), b = String(y.createdAt || "\uffff"); return a < b ? -1 : a > b ? 1 : 0; });
  anns = anns.concat(added);
  return { anns: plain(anns), general, review: plain(review) };
}
function pendingCount(){
  if (!cur) return 0;
  let n = 0; for (const ch of cur.changes.values()) if (!inSnapshot(cur.bundle, ch)) n++;
  return n;
}

async function openDoc(docId){
  await ready;
  if (dbState !== "ready") return { ok:false, error: tr("artifact.dbUnavailable", { error: dbError }) };
  await waitDocs(10000);
  let rec = docs.get(docId);
  if (!rec) { try { const s = await db.doc("docs/" + docId).get(); rec = s.exists ? s.data() : null; } catch (e) { return { ok:false, error: errText(e) }; } }
  if (!rec) return { ok:false, error: tr("artifact.notFound") };
  let bundle;
  try {
    if (!rec.asset) throw new Error("no asset");
    const r = await fetch("/_blob/" + encodeURIComponent(rec.asset));
    if (!r.ok) throw new Error("HTTP " + r.status);
    bundle = await r.json();
  } catch (e) { return { ok:false, error: tr("artifact.bundleFail", { error: e.message }) }; }
  if (bundle && bundle.cliVersion && newer(bundle.cliVersion, VERSION) && VERSION.indexOf("__") < 0) showVersion(bundle.cliVersion);
  if (!bundle || bundle.format !== 1) return { ok:false, error: tr("artifact.formatUnknown", { format: bundle ? bundle.format : "?", host: rec.host || "?" }) };
  if (bundle.docId !== docId) return { ok:false, error: tr("artifact.bundleFail", { error: "docId " + bundle.docId }) };

  let snap;
  try { snap = await db.collection(changesPath(docId)).limit(LIMIT).get(); }
  catch (e) { return { ok:false, error: errText(e) }; }
  const changes = new Map();
  for (const d of snap.docs) { const v = d.data(); if (v && v.v === 1) changes.set(d.id, v); }
  if (!snap.metadata.fromCache) {                  // 清理：已經包含在推送包裡的修改（已匯入、重推過）刪掉；只依確定的資料做
    for (const [key, ch] of [...changes]) {
      if (!inSnapshot(bundle, ch)) continue;
      try { await db.doc(changesPath(docId) + "/" + key).delete(); changes.delete(key); } catch (_) { /* 下次開檔再清 */ }
    }
  }

  if (cur && cur.unsub) cur.unsub();
  const view = overlay(bundle, changes);
  cur = { docId, rec, bundle, changes, version: ++clock, mine: new Set(), unsub: null,
          base: { anns: new Map(view.anns.map(a => [a.id, a])), general: view.general, review: view.review } };
  const me = cur;
  me.unsub = db.collection(changesPath(docId)).limit(LIMIT).onSnapshot(s => {
    if (cur !== me || s.metadata.fromCache) return;   // 只比對資料庫確認過的資料，快取可能是舊的
    const now = new Map();
    for (const d of s.docs) { const v = d.data(); if (v && v.v === 1) now.set(d.id, v); }
    let elsewhere = false;                         // 不是自己寫的修改出現或消失＝別處（另一個視窗）改過
    for (const [key, v] of now) { const known = me.changes.get(key); if (!(known && known.sum === v.sum) && !me.mine.has(v.sum)) elsewhere = true; }
    for (const [key, v] of me.changes) if (!now.has(key)) {
      if (me.mine.has(v.sum)) now.set(key, v);     // 自己剛寫的，這份快照還沒包含
      else if (!me.mine.has("del:" + key)) elsewhere = true;
    }
    if (elsewhere) me.version = ++clock;           // reviewer.js 輪詢時看到版本變了，就提示重新載入、暫停存檔
    me.changes = now;
    renderBar();
  }, () => {});
  renderBar();
  return { ok:true, path: docId, dir: rec.host || "", name: bundle.name || rec.name || docId, content: bundle.text,
           annotations: plain(view.anns), review: plain(view.review), generalComment: view.general,   // 另給一份：reviewer.js 會直接改註解物件，基準不能跟著變
           updatedAt: versionOf(cur), hash: bundle.hash, sidecarError: null };
}

async function writeChange(type, id, data){        // 寫一筆修改（決策 4）；成功後更新基準
  const c = cur, docId = c.docId, key = await keyOf(type, id);
  const prev = c.changes.get(key);
  let from;
  if (prev && "from" in prev) from = prev.from;   // 同一項再改：from 維持第一次的值
  else {
    const v = snapItem(c.bundle, { type, id });
    from = (type === "annotation" && !v) ? null : await sumOf(docId, D.versionValue(type, id, v === undefined ? null : v));
  }
  const ch = { v: 1, type, data: D.foldSpaces(plain(data)), from };   // 特殊空白先換掉，AI 才抄得對（design 的 Risks）
  if (type === "annotation") ch.id = id;
  ch.sum = await sumOf(docId, D.changeValue(ch));
  ch.fieldSums = {};
  if (ch.data && typeof ch.data === "object") for (const k of Object.keys(ch.data)) ch.fieldSums[k] = await sumOf(docId, ch.data[k]);
  c.mine.add(ch.sum);
  await db.doc(changesPath(docId) + "/" + key).set(ch);
  c.changes.set(key, ch);
  if (type === "annotation") { if (data === null) c.base.anns.delete(id); else c.base.anns.set(id, ch.data); }
  else if (type === "general") c.base.general = ch.data.text;
  else c.base.review = ch.data;
}

async function save(body){
  if (!cur || body.path !== cur.docId) return { ok:false, error:"not open" };
  if ((body.base || null) !== versionOf(cur)) return { ok:false, error:"conflict" };
  const c = cur, list = Array.isArray(body.annotations) ? body.annotations : [];
  try {
    const seen = new Set();
    for (const a of list) {
      if (!a || typeof a.id !== "string" || seen.has(a.id)) continue;
      seen.add(a.id);
      const clean = plain(D.annToSave(a)), was = c.base.anns.get(a.id);
      if (!was || !sameAnn(D.foldSpaces(clean), D.foldSpaces(was))) await writeChange("annotation", a.id, clean);   // 只差空白種類不算改過
    }
    for (const id of [...c.base.anns.keys()]) if (!seen.has(id)) await writeChange("annotation", id, null);
    if ("generalComment" in body) {
      const text = typeof body.generalComment === "string" ? body.generalComment : "";
      if (blank(D.foldSpaces(text)) !== blank(D.foldSpaces(c.base.general))) await writeChange("general", null, { text });
    }
  } catch (e) { renderBar(); return { ok:false, error: errText(e) }; }
  renderBar();
  return { ok:true, updatedAt: versionOf(c) };
}

async function review(body){
  if (!cur || body.path !== cur.docId) return { ok:false, error:"not open" };
  if ((body.base || null) !== versionOf(cur)) return { ok:false, error:"conflict" };
  const c = cur, rec = docs.get(c.docId) || c.rec;
  let rv = null;
  if (body.done) {
    if (body.hash !== c.bundle.hash || rec.hash !== c.bundle.hash) return { ok:false, error:"stale" };   // AI 已重推（決策 8）
    rv = { status:"done", at: new Date().toISOString(), hash: c.bundle.hash };
  }
  try { if (D.canonicalJSON(rv) !== D.canonicalJSON(c.base.review)) await writeChange("review", null, rv); }
  catch (e) { renderBar(); return { ok:false, error: errText(e) }; }
  renderBar();
  return { ok:true, updatedAt: versionOf(c), review: plain(c.base.review) };
}

function sidebar(params){
  if (dbState !== "ready") return { ok:false };
  const when = s => { try { return new Date(s).toLocaleString([], { dateStyle:"short", timeStyle:"short" }); } catch (_) { return ""; } };
  const queue = [...docs.entries()]
    .sort((a, b) => String(b[1].pushedAt || "").localeCompare(String(a[1].pushedAt || "")))
    .map(([id, r]) => ({ path: id, name: r.name || id, dir: [r.host, when(r.pushedAt)].filter(Boolean).join(" · "),
                         title: r.path || id, pushedAt: r.pushedAt || null, unread: false }));
  let current = null;
  if (params && params.current) {
    const r = docs.get(params.current);
    current = { hash: r ? r.hash || null : null, updatedAt: cur && cur.docId === params.current ? versionOf(cur) : null };
  }
  return { ok:true, queue, history:[], pinned:[], favorites:[], current };
}

/* ───────────── 語系（讀頁面裡的 locales/，換掉本機專用的說法） ───────────── */
const OVERRIDES = { "nav.queue":"artifact.queue", "nav.queueEmpty":"artifact.queueEmpty", "doc.empty":"artifact.empty", "msg.noServer":"artifact.noDb" };
async function locales(){
  const r = await fetch("locales/_index.json"); const list = await r.json();
  return { ok:true, locales: Array.isArray(list) ? list : [] };
}
async function locale(code){
  if (!/^[A-Za-z][A-Za-z0-9-]*$/.test(code || "")) return { ok:false, error:"locale not found" };
  const r = await fetch("locales/" + code + ".json");
  if (!r.ok) return { ok:false, error:"locale not found" };
  const strings = Object.assign({}, await r.json());
  for (const [k, v] of Object.entries(OVERRIDES)) if (typeof strings[v] === "string") strings[k] = strings[v];
  return { ok:true, code, strings };
}

/* ───────────── 移除文件（決策 10） ───────────── */
async function removeDoc(){
  if (!cur || typeof window.ask !== "function") return;
  const c = cur, rec = docs.get(c.docId) || c.rec, n = pendingCount();
  const msg = tr("artifact.removeConfirm", { name: rec.name || c.bundle.name, host: rec.host || "?" }) + (n ? "\n\n" + tr("artifact.removePending", { n }) : "");
  if (!(await window.ask(msg))) return;
  if (c.unsub) c.unsub();
  try {
    for (;;) {                                     // 修改先刪（中途失敗時文件紀錄還在，可以再按一次）
      const s = await db.collection(changesPath(c.docId)).limit(LIMIT).get();
      if (!s.docs.length) break;
      for (const d of s.docs) { c.mine.add("del:" + d.id); await db.doc(changesPath(c.docId) + "/" + d.id).delete(); }
    }
    if (assets) for (const id of [rec.asset, ...(Array.isArray(rec.oldAssets) ? rec.oldAssets : [])]) {
      if (typeof id === "string" && id) { try { await assets.delete(id); } catch (_) { /* 已經不在就算了 */ } }
    }
    await db.doc("docs/" + c.docId).delete();
  } catch (e) { if (typeof window.tell === "function") window.tell(tr("artifact.removeFail", { error: errText(e) })); return; }
  docs.delete(c.docId); cur = null;
  const next = sidebar().queue[0];
  if (next && typeof window.loadFile === "function") window.loadFile(next.path);
  else location.reload();
}

/* ───────────── 標題列：尚未匯入的筆數、移除、資料庫狀態與版本提示 ───────────── */
let versionNote = "";
function showVersion(v){ versionNote = v; renderBar(); }
function renderBar(){
  const p = $("#artPending"), rm = $("#artRemove"), note = $("#artNotice");
  if (!p || !rm || !note) return;
  const n = pendingCount();
  p.hidden = !n; p.textContent = n ? tr("artifact.pending", { n }) : "";
  rm.hidden = !cur;
  const lines = [];
  if (dbState === "waiting") lines.push(tr("artifact.dbWaiting"));
  if (dbState === "unavailable") lines.push(tr("artifact.dbUnavailable", { error: dbError }));
  if (versionNote) lines.push(tr("artifact.newer", { version: versionNote, page: VERSION }));
  const shown = lines.filter(Boolean);
  note.hidden = !shown.length; note.innerHTML = shown.map(esc).join("<br>");
}
function setupBar(){
  const copy = $("#btnCopy"), notice = $("#notice");
  if (!copy || !notice) return;
  copy.insertAdjacentHTML("beforebegin",
    '<span id="artPending" class="badge" hidden data-i18n-title="artifact.pendingTitle"></span>' +
    '<button id="artRemove" hidden data-i18n="artifact.remove" data-i18n-title="artifact.removeTitle"></button>');
  notice.insertAdjacentHTML("afterend", '<div id="artNotice" hidden></div>');
  $("#artRemove").addEventListener("click", removeDoc);
  new MutationObserver(renderBar).observe(document.documentElement, { attributes:true, attributeFilter:["lang"] });   // 換語言後重寫動態文字
  renderBar();
}
setupBar();

/* ───────────── 給 reviewer.js 的介面（跟 httpApi 同一組方法） ───────────── */
window.MDRApi = {
  async get(name, params){
    params = params || {};
    if (name === "file") return openDoc(String(params.path || ""));
    if (name === "sidebar") { await Promise.race([ready, new Promise(r => setTimeout(r, 50))]); return sidebar(params); }
    if (name === "locales") return locales();
    if (name === "locale") return locale(params.code);
    if (name === "browse") return { ok:true, dir:"", parent:null, entries:[] };
    return { ok:false, error:"not found" };
  },
  async post(name, body){
    await ready;
    if (dbState !== "ready") return { ok:false, error: tr("artifact.dbUnavailable", { error: dbError }) };
    if (name === "save") return save(body || {});
    if (name === "review") return review(body || {});
    if (name === "favorite" || name === "dequeue") return { ok:true };
    return { ok:false, error:"not found" };
  },
  mermaid(){ return MERMAID; },
  async initialFile(){                             // 最近推送的那一份；資料庫不能用或沒有文件時不開
    await ready;
    if (dbState !== "ready") return null;
    await waitDocs(10000);
    const first = sidebar().queue[0];
    return first ? first.path : null;
  },
};
})();

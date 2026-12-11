// reviewer.js 的靜態檢查：node test/static.test.cjs（npm test 會跑）。
// 所有資料請求都要經過 api（本機是 httpApi，Artifact 頁面是 window.MDRApi）。
// httpApi 以外若出現 fetch( 或 "/api/，代表有請求繞過介面，Artifact 頁面上會壞掉。
"use strict";
const assert = require("assert");
const fs = require("fs"), path = require("path");

const src = fs.readFileSync(path.join(__dirname, "..", "reviewer.js"), "utf8").replace(/\r\n/g, "\n");
let n = 0; function t(name, fn){ fn(); n++; console.log("ok -", name); }

const start = src.indexOf("\nconst httpApi = {\n");
const end = start < 0 ? -1 : src.indexOf("\n};\n", start);
const block = start < 0 || end < 0 ? "" : src.slice(start, end + 3);
const rest = block ? src.slice(0, start) + src.slice(end + 3) : src;
const lineOf = i => src.slice(0, i).split("\n").length;
function hits(text, needle){
  const out = []; let i = text.indexOf(needle);
  while (i >= 0) { out.push(i); i = text.indexOf(needle, i + 1); }
  return out;
}

t("找得到 httpApi 區塊，而且它負責送 /api/* 請求", () => {
  assert.ok(block, "reviewer.js 裡找不到 `const httpApi = {` … `};` 區塊");
  assert.ok(block.includes("fetch("), "httpApi 裡沒有 fetch(");
  assert.ok(block.includes('"/api/'), 'httpApi 裡沒有 "/api/');
});

t("httpApi 以外沒有 fetch( 與 \"/api/", () => {
  const offset = i => (i < start ? i : i + block.length);   // 換回原檔位置，報行號
  for (const needle of ["fetch(", '"/api/']) {
    const found = hits(rest, needle).map(i => "L" + lineOf(offset(i)));
    assert.deepStrictEqual(found, [], `reviewer.js 在 httpApi 以外出現 ${needle}：${found.join(", ")}`);
  }
});

t("有 window.MDRApi 時改用它", () => {
  assert.ok(/const api = window\.MDRApi \|\| httpApi;/.test(src), "找不到 `const api = window.MDRApi || httpApi;`");
});

t("reviewer.js 不用 confirm／alert／prompt（Artifact 的內嵌框架會擋掉，改用頁面內對話框）", () => {
  const found = ["confirm(", "alert(", "prompt("].filter(f => new RegExp("(^|[^\\w.])" + f.replace("(", "\\(")).test(src));
  assert.deepStrictEqual(found, []);
});

t("reviewer-artifact.js 設定 window.MDRApi，並留有版本位置給 --artifact-page", () => {
  const art = fs.readFileSync(path.join(__dirname, "..", "reviewer-artifact.js"), "utf8");
  assert.ok(art.includes("window.MDRApi = {"));
  assert.ok(art.includes('const VERSION = "__MDR_VERSION__"'));
});

t("內建語系的鍵一致（en 與 zh-Hant）", () => {
  const keys = f => Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname, "..", "locales", f), "utf8"))).sort();
  const en = keys("en.json"), zh = keys("zh-Hant.json");
  assert.deepStrictEqual(en.filter(k => !zh.includes(k)), [], "zh-Hant 缺少的鍵");
  assert.deepStrictEqual(zh.filter(k => !en.includes(k)), [], "en 缺少的鍵");
});

console.log(n + " tests passed");

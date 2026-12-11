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

console.log(n + " tests passed");

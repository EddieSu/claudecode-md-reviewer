// 把 page.html 組成可發布的 index.html：內嵌 reviewer-diff.js，以及 reviewer.js 的 Markdown 渲染器（原樣複製，不另寫一份）。
// 用法：node spike/artifact/build.cjs
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const noClose = s => s.replace(/<\/script/gi, "<\\/script");

const reviewer = read("reviewer.js");
const from = reviewer.indexOf("/* ───────────────────────── markdown → html");
const to = reviewer.indexOf("/* ───────────────────────── doc render");
if (from < 0 || to < 0) throw new Error("reviewer.js 找不到渲染器的起訖標記");

const page = fs.readFileSync(path.join(__dirname, "page.html"), "utf8")
  .replace("/*@@DIFF@@*/", () => noClose(read("reviewer-diff.js")))
  .replace("/*@@RENDER@@*/", () => noClose(reviewer.slice(from, to)));

fs.writeFileSync(path.join(__dirname, "index.html"), page);
console.log("wrote spike/artifact/index.html", page.length, "bytes");

// sidecar.cjs 的測試：node test/sidecar.test.cjs（npm test 會跑）。純 assert，不需框架。
"use strict";
const assert = require("assert");
const fs = require("fs"), path = require("path"), os = require("os");
const S = require("../sidecar.cjs");

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), "mdr-sidecar-test-"));
let n = 0; function t(name, fn){ fn(); n++; console.log("ok -", name); }
const md = name => { const p = path.join(DIR, name); fs.writeFileSync(p, "# x\n"); return p; };
const leftovers = () => fs.readdirSync(DIR).filter(f => f.endsWith(".tmp"));

try {
  t("sidecarOf：去掉 .md（不分大小寫）加 .review.json", () => {
    assert.strictEqual(S.sidecarOf("a/b.md"), "a/b.review.json");
    assert.strictEqual(S.sidecarOf("a/B.MD"), "a/B.review.json");
  });

  t("hashOf：BOM、CRLF、行尾空白不影響指紋", () => {
    assert.strictEqual(S.hashOf("﻿a\r\nb  \n"), S.hashOf("a\nb\n"));
    assert.notStrictEqual(S.hashOf("a\nb\n"), S.hashOf("a\nc\n"));
  });

  t("readSidecar：沒有檔案、正常、壞檔、不是物件", () => {
    const p = md("r.md");
    assert.deepStrictEqual(S.readSidecar(p), { data: null });
    fs.writeFileSync(S.sidecarOf(p), '{"a":1}');
    assert.deepStrictEqual(S.readSidecar(p), { data: { a: 1 } });
    fs.writeFileSync(S.sidecarOf(p), "<<<<<<< HEAD\n");
    assert.ok(S.readSidecar(p).error);
    fs.writeFileSync(S.sidecarOf(p), "[1]");
    assert.ok(S.readSidecar(p).error);
  });

  t("writeSidecar：保留未知欄位；patch 沒放的鍵不動，值為 undefined 的鍵移除", () => {
    const p = md("w.md");
    fs.writeFileSync(S.sidecarOf(p), JSON.stringify({ annotations: [], review: { status: "done" }, future: 1, updatedAt: "u1" }));
    let [code, body] = S.writeSidecar(p, "u1", { annotations: [{ id: "a" }] });
    assert.strictEqual(code, 200);
    let s = JSON.parse(fs.readFileSync(S.sidecarOf(p), "utf8"));
    assert.deepStrictEqual(s.review, { status: "done" }); assert.strictEqual(s.future, 1);
    assert.strictEqual(s.updatedAt, body.updatedAt); assert.notStrictEqual(s.updatedAt, "u1");
    [code, body] = S.writeSidecar(p, s.updatedAt, { review: undefined });
    s = JSON.parse(fs.readFileSync(S.sidecarOf(p), "utf8"));
    assert.strictEqual("review" in s, false); assert.deepStrictEqual(s.annotations, [{ id: "a" }]);
    assert.deepStrictEqual(leftovers(), []);
  });

  t("writeSidecar：壞檔 409 corrupt、base 不符 409 conflict，都不寫", () => {
    const p = md("c.md");
    fs.writeFileSync(S.sidecarOf(p), "not json");
    assert.strictEqual(S.writeSidecar(p, null, { a: 1 })[1].error, "corrupt");
    assert.strictEqual(fs.readFileSync(S.sidecarOf(p), "utf8"), "not json");
    fs.writeFileSync(S.sidecarOf(p), '{"updatedAt":"u2"}');
    assert.strictEqual(S.writeSidecar(p, "u1", { a: 1 })[1].error, "conflict");
    assert.strictEqual(S.writeSidecar(p, null, { a: 1 })[1].error, "conflict");
    assert.strictEqual(fs.readFileSync(S.sidecarOf(p), "utf8"), '{"updatedAt":"u2"}');
  });

  t("writeAtomic：改名失敗時刪掉暫存檔、目標不變", () => {
    const target = path.join(DIR, "dir-target");
    fs.mkdirSync(target);                                   // 目標是資料夾 → 改名一定失敗
    assert.throws(() => S.writeAtomic(target, "x"));
    assert.ok(fs.statSync(target).isDirectory());
    assert.deepStrictEqual(leftovers(), []);
  });

  t("writeAtomic：寫完沒有殘留暫存檔，內容完整", () => {
    const target = path.join(DIR, "ok.json");
    S.writeAtomic(target, "first");
    S.writeAtomic(target, "second");
    assert.strictEqual(fs.readFileSync(target, "utf8"), "second");
    assert.deepStrictEqual(leftovers(), []);
  });

  console.log(n + " tests passed");
} finally {
  fs.rmSync(DIR, { recursive: true, force: true });
}

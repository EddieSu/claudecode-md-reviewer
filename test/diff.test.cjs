// reviewer-diff.js 的自我檢查：node test/diff.test.cjs（npm test）。純 assert，不需框架。
"use strict";
const assert = require("assert");
const D = require("../reviewer-diff.js");

// 測試用：依序排區塊（每塊之間空一行），行號自動算
function B(...srcs){ let line=1; return srcs.map(src=>{ const b={ line, end:line+src.split("\n").length-1, src }; line=b.end+2; return b; }); }
function ann(blocks,i,quote){ return { id:"x", line:blocks[i].line, quote, context:D.contextAt(blocks,i) }; }
function at(a,blocks){ return D.reanchor([a],blocks).get("x"); }
const changes = ops => ops.filter(o=>o[0]!=="=");
let n=0; function t(name,fn){ fn(); n++; console.log("ok -", name); }

const P = "Para one has some words here for testing.";

t("normText 去 BOM、統一換行、去行尾空白", ()=>{
  assert.strictEqual(D.normText("﻿a\r\nb  \rc\t"), "a\nb\nc");
});

t("段落沒變、上方插入 30 段 → SAME，行號跟著走", ()=>{
  const old=B("# T", P, "## H2"), a=ann(old,1,"some words");
  const ins=Array.from({length:30},(_,i)=>"Inserted "+i+".");
  const now=B(...ins, "# T", P, "## H2");
  const r=at(a,now);
  assert.strictEqual(r.state,"same"); assert.strictEqual(r.line, now[31].line);
});

t("改一個字 → CHANGED，差異只標那個字", ()=>{
  const old=B("# T", P, "## H2"), a=ann(old,1,"some");
  const now=B("# T", P.replace("some","many"), "## H2");
  const r=at(a,now);
  assert.strictEqual(r.state,"changed");
  assert.deepStrictEqual(changes(D.textDiff(a.context.block, r.src)), [["-","some"],["+","many"]]);
});

t("重新折行、字沒變 → SAME", ()=>{
  const old=B("# T", "Para one has\nsome words here.", "## H2"), a=ann(old,1,"some");
  const now=B("# T", "Para one has some\nwords here.", "## H2");
  assert.strictEqual(at(a,now).state,"same");
});

t("有序清單重新編號 → SAME", ()=>{
  const old=B("1. First item", "3. Third item text", "4. Fourth"), a=ann(old,1,"Third");
  const now=B("1. First item", "4. Third item text", "5. Fourth");
  assert.strictEqual(at(a,now).state,"same");
});

t("刪掉清單項 macOS → GONE，不會變成「macOS → Linux」", ()=>{
  const old=B("- Support Windows", "- Support macOS", "- Support Linux"), a=ann(old,1,"macOS");
  const now=B("- Support Windows", "- Support Linux");
  assert.strictEqual(at(a,now).state,"gone");
});

t("標題改名、鄰居沒變 → CHANGED", ()=>{
  const old=B("Intro para text.", "## Summary", "Body para text here."), a=ann(old,1,"Summary");
  const now=B("Intro para text.", "## Overview", "Body para text here.");
  const r=at(a,now);
  assert.strictEqual(r.state,"changed"); assert.strictEqual(r.src,"## Overview");
});

t("標題被刪、還有別的標題 → GONE", ()=>{
  const old=B("## Background", "Text A is here.", "## Summary", "Text B is here.", "## Risks", "Text C."), a=ann(old,2,"Summary");
  const now=B("## Background", "Text A is here.", "Text B is here.", "## Risks", "Text C.");
  assert.strictEqual(at(a,now).state,"gone");
});

t("同一段出現兩次、被註解的那份被改 → 在被改的那份 CHANGED", ()=>{
  const S="Same paragraph text repeated twice here.";
  const old=B("## A", S, "## B", S, "## C"), a=ann(old,3,"repeated");
  const now=B("## A", S, "## B", S+" Edited.", "## C");
  const r=at(a,now);
  assert.strictEqual(r.state,"changed"); assert.strictEqual(r.line, now[3].line);
});

t("同一標題出現兩次、中間插入 90 段 → 留在被註解的那份", ()=>{
  const old=B("### Example", "First body.", "### Other", "### Example", "Second body."), a=ann(old,3,"Example");
  const ins=Array.from({length:90},(_,i)=>"Filler "+i+".");
  const now=B("### Example", "First body.", ...ins, "### Other", "### Example", "Second body.");
  const r=at(a,now);
  assert.strictEqual(r.state,"same"); assert.strictEqual(r.line, now[now.length-2].line);
});

t("舊註解（無 context）：quote 唯一且夠長 → SAME＋回填；出現多處 → 不回填", ()=>{
  const now=B("# T", P, "## H2");
  const r1=at({ id:"x", line:99, quote:"Para one has some words" }, now);
  assert.strictEqual(r1.state,"same"); assert.strictEqual(r1.line, now[1].line);
  assert.deepStrictEqual(r1.backfill, { block:P, prev:"# T", next:"## H2" });
  const dup=B("Shared words in this sentence.", "Shared words in this sentence too.");
  const r2=at({ id:"x", line:1, quote:"Shared words in this sentence" }, dup);
  assert.strictEqual(r2.state,"same"); assert.strictEqual(r2.backfill, undefined);
});

t("舊註解：quote 到處都找不到 → UNVERIFIED，行號不動", ()=>{
  const r=at({ id:"x", line:7, quote:"nowhere to be found" }, B("# T", P));
  assert.strictEqual(r.state,"unverified"); assert.strictEqual(r.line,7);
});

t("CRLF 的 context 對 LF 的文件 → SAME", ()=>{
  const now=B("# T", "Line a\nLine b", "## H2");
  const a={ id:"x", line:3, quote:"Line", context:{ block:"Line a\r\nLine b", prev:"# T\r", next:"## H2" } };
  assert.strictEqual(at(a,now).state,"same");
});

t("sim 邊界不出 NaN", ()=>{
  for(const [x,y] of [["",""],["a",""],["a","b"],["一","一"]]) assert.ok(!Number.isNaN(D.sim(x,y)), x+"|"+y);
  assert.strictEqual(D.sim("a","a"),1); assert.strictEqual(D.sim("a","b"),0);
});

t("差異逐字（中文一字一 token、emoji 不拆半、先刪後加）", ()=>{
  assert.deepStrictEqual(changes(D.textDiff("約一億筆資料", "約一點二億筆資料")), [["+","點二"]]);
  assert.deepStrictEqual(changes(D.textDiff("簽名 🤖", "簽名 🤗")), [["-","🤖"],["+","🤗"]]);
  assert.deepStrictEqual(changes(D.textDiff("a b", "c d")).map(o=>o[0]), ["-","+"]);
});

t("多行表格只改一格 → 差異只在那一格", ()=>{
  const rows=Array.from({length:60},(_,i)=>"| r"+i+" | v"+i+" |");
  const after=rows.slice(); after[30]="| r30 | CHANGED |";
  assert.deepStrictEqual(changes(D.textDiff(rows.join("\n"), after.join("\n"))), [["-","v30"],["+","CHANGED"]]);
});

// ── 註解分類 ──
const EIGHT=["see-comment","agree","explain-more","offer-alternatives","delete-text","rethink-first-principles","state-positively","drop-feature"];

t("KINDS 依序列出八類與符號", ()=>{
  assert.deepStrictEqual(D.KINDS.map(k=>k.kind), EIGHT);
  assert.deepStrictEqual(D.KINDS.map(k=>k.sym), ["※","✓","?","⇄","−","↺","+","⊘"]);
});

t("kindOf：八類原樣回傳，其他一律 see-comment", ()=>{
  for(const k of EIGHT) assert.strictEqual(D.kindOf({kind:k}), k);
  for(const k of [undefined, "nitpick", "Agree", 3, {}, null, ["agree"], 'x" onmouseover="alert(1)'])
    assert.strictEqual(D.kindOf({kind:k}), "see-comment", String(k));
  assert.strictEqual(D.kindOf({color:"green"}), "see-comment");
  assert.strictEqual(D.kindOf(null), "see-comment");
});

t("isTodo：「同意」不算待辦，已解決都不算", ()=>{
  assert.strictEqual(D.isTodo({status:"open", kind:"agree"}), false);
  assert.strictEqual(D.isTodo({status:"open", kind:"see-comment"}), true);
  assert.strictEqual(D.isTodo({status:"open", color:"yellow"}), true);        // 舊註解
  assert.strictEqual(D.isTodo({status:"open", kind:"nitpick"}), true);        // 不認得 → 見說明
  for(const k of [...EIGHT, undefined]) assert.strictEqual(D.isTodo({status:"resolved", kind:k}), false, String(k));
});

t("annToSave：舊註解原樣、陌生欄位保留、沒有 comment 存成空字串", ()=>{
  const old={ id:"amqkk2o101n05", line:14, quote:"一億筆", comment:"怎麼算的", color:"yellow", status:"resolved", createdAt:"2026-06-19T06:36:31.141Z" };
  const before=JSON.stringify(old), out=D.annToSave(old);
  assert.deepStrictEqual(out, old); assert.strictEqual(JSON.stringify(out), before);
  assert.ok(!("kind" in out)); assert.notStrictEqual(out, old);
  const odd={ id:"b", line:3, quote:"q", comment:"c", kind:"nitpick", status:"open", createdAt:"t", futureField:{ a:[1,2] } };
  assert.deepStrictEqual(D.annToSave(odd), odd);
  const noC={ id:"c", line:1, quote:"q", kind:"agree", status:"open", createdAt:"t" };
  assert.strictEqual(D.annToSave(noC).comment, "");
  assert.ok(!("color" in D.annToSave(noC)));
});

t("newAnnotation：一定有 kind、comment 是字串、沒有 color", ()=>{
  const a=D.newAnnotation({ id:"x", line:2, quote:"q", comment:"", kind:"delete-text", color:"pink" });
  assert.strictEqual(a.kind, "delete-text"); assert.strictEqual(a.comment, ""); assert.ok(!("color" in a));
  assert.strictEqual(a.status, "open"); assert.ok(!("context" in a)); assert.strictEqual(typeof a.createdAt, "string");
  const b=D.newAnnotation({ id:"y", line:2, quote:"q", context:{ block:"q", prev:null, next:null } });
  assert.strictEqual(b.kind, "see-comment"); assert.strictEqual(b.comment, ""); assert.deepStrictEqual(b.context, { block:"q", prev:null, next:null });
  assert.strictEqual(D.newAnnotation({ id:"z", line:1, quote:"q", comment:"c", kind:"bogus" }).kind, "see-comment");
});

t("locateQuote 跨片段、跨段、忽略空白；只有空白的中間片段整個上色；不回空範圍", ()=>{
  assert.deepStrictEqual(D.locateQuote(["第三段 A。","第四段 B。"], "第三段 A。 第四段 B。", 1), [[0,0,6],[1,0,6]]);
  assert.deepStrictEqual(D.locateQuote(["有","粗體"," ","code"], "有粗體 code", 4), [[0,0,1],[1,0,2],[2,0,1],[3,0,4]]);
  assert.deepStrictEqual(D.locateQuote(["ab ","cd"], "b", 2), [[0,1,2]]);
  assert.deepStrictEqual(D.locateQuote(["a ","\n","b"], "a b", 3), [[0,0,2],[1,0,1],[2,0,1]]);   // 片段尾的空白也塗，不留縫
  assert.deepStrictEqual(D.locateQuote(["x","  ","y"], "y", 3), [[2,0,1]]);   // 起點前的空白片段不回空範圍
});

t("locateQuote 起點必須在區塊內；找不到、空引文回 null", ()=>{
  assert.strictEqual(D.locateQuote(["區塊","後面才有 X"], "X", 1), null);
  assert.deepStrictEqual(D.locateQuote(["X 在區塊","X 在後面"], "X", 1), [[0,0,1]]);   // 取第一個
  assert.strictEqual(D.locateQuote(["abc"], "abd", 1), null);
  assert.strictEqual(D.locateQuote(["abc"], "  ", 1), null);
});

t("canonicalJSON：鍵依字碼排序（大寫在前、非 ASCII 在後），巢狀也排，陣列順序不變", ()=>{
  assert.strictEqual(D.canonicalJSON({ b:1, a:{ z:[3,1,{ y:1, X:2 }], é:1, E:2, e:3 } }),
    '{"a":{"E":2,"e":3,"z":[3,1,{"X":2,"y":1}],"é":1},"b":1}');
});

t("canonicalJSON：null、空字串、空物件與陣列、數字照 JSON.stringify", ()=>{
  assert.strictEqual(D.canonicalJSON(null), "null");
  assert.strictEqual(D.canonicalJSON({ n:null, s:"", o:{}, a:[], x:1.5, y:-0, z:1e-7 }), '{"a":[],"n":null,"o":{},"s":"","x":1.5,"y":0,"z":1e-7}');
});

t("canonicalJSON：中文、emoji、不換行空白、換行與 tab 跟 JSON.stringify 的跳脫一致", ()=>{
  const s="中文「測試」👍🏽 👨‍👩‍👧 a b c\n第二行\r\n\t";
  assert.strictEqual(D.canonicalJSON({ s }), JSON.stringify({ s }));
  assert.deepStrictEqual(JSON.parse(D.canonicalJSON({ s })), { s });
});

t("canonicalJSON：undefined 的鍵略過、陣列裡的 undefined 變 null（同 JSON.stringify）", ()=>{
  assert.strictEqual(D.canonicalJSON({ a:undefined, b:[undefined, 1] }), '{"b":[null,1]}');
  const v={ q:[1,{ m:undefined, k:"v" }], p:undefined };
  assert.strictEqual(D.canonicalJSON(v), D.canonicalJSON(JSON.parse(JSON.stringify(v))));
});

t("sumText／versionValue／changeValue：綁文件代號；註解帶 id，其它意見與完成紀錄不帶", ()=>{
  assert.strictEqual(D.sumText("d1", { b:1, a:2 }), 'd1\n{"a":2,"b":1}');
  assert.deepStrictEqual(D.versionValue("annotation","x",{ q:1 }), { type:"annotation", id:"x", data:{ q:1 } });
  assert.deepStrictEqual(D.versionValue("general","ignored",{ text:"" }), { type:"general", data:{ text:"" } });
  assert.deepStrictEqual(D.changeValue({ v:1, type:"review", id:"r", data:null, from:"f", sum:"s" }), { type:"review", data:null, from:"f" });
  assert.deepStrictEqual(D.changeValue({ v:1, type:"annotation", id:"x", data:null, from:null }), { type:"annotation", id:"x", data:null, from:null });
});

t("foldSpaces：Unicode 空白類裡一般空白與全形空白以外的都換成一般空白；其餘字元、鍵名、非字串照舊", ()=>{
  const c=cp=>String.fromCodePoint(cp);
  for(const cp of [0xa0,0x1680,0x2000,0x2002,0x2009,0x200a,0x202f,0x205f]) assert.strictEqual(D.foldSpaces("a"+c(cp)+"b"), "a b", cp.toString(16));
  const keep="全形"+c(0x3000)+"空白、零寬"+c(0x200b)+c(0x200d)+c(0xfeff)+"、換行\n\r\t👨‍👩‍👧";
  assert.strictEqual(D.foldSpaces(keep), keep);
  const key="k"+c(0xa0);
  const v={ [key]:"x"+c(0xa0), n:null, b:true, x:1.5, a:["y"+c(0x2009), { q:c(0x202f) }], ctx:{ block:"p"+c(0xa0)+"q", prev:null } };
  assert.deepStrictEqual(D.foldSpaces(v), { [key]:"x ", n:null, b:true, x:1.5, a:["y ", { q:" " }], ctx:{ block:"p q", prev:null } });
  assert.strictEqual(D.foldSpaces(null), null);
  assert.strictEqual(D.foldSpaces(undefined), undefined);
});

console.log(`\n${n} checks passed`);

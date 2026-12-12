// 審閱紀錄檔（<base>.review.json）的讀寫與文件指紋：server.cjs 與 CLI（--artifact-import、推送包）共用同一份。
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { normText } = require("./reviewer-diff.js");   // 與前端共用同一份正規化（指紋才會跨平台一致）

function sidecarOf(fp){ return fp.replace(/\.md$/i,"") + ".review.json"; }
function hashOf(text){ return crypto.createHash("sha256").update(normText(text),"utf8").digest("hex"); }   // 文件指紋

function readSidecar(fp){                         // {data:null}=還沒有；{data}=正常；{error}=存在但讀不懂（例如 git 衝突標記）→ 絕不覆寫
  let raw;
  try{ raw=fs.readFileSync(sidecarOf(fp),"utf8"); }catch(e){ return e.code==="ENOENT" ? {data:null} : {error:e.message}; }
  try{ const d=JSON.parse(raw); if(!d || typeof d!=="object" || Array.isArray(d)) throw new Error("not a JSON object"); return {data:d}; }
  catch(e){ return {error:e.message}; }
}

// 先寫同資料夾的暫存檔再改名：寫到一半被中斷時，留下的是舊檔或新檔，不會是截斷的檔。
// Windows 上目標被別的程式短暫開著（防毒、同步軟體）時改名會失敗，稍等重試幾次。
function writeAtomic(target, text){
  const tmp = path.join(path.dirname(target), path.basename(target)+"."+process.pid+"-"+crypto.randomBytes(4).toString("hex")+".tmp");
  try{
    fs.writeFileSync(tmp, text);
    for(let i=0;;i++){
      try{ fs.renameSync(tmp, target); return; }
      catch(e){
        if(i>=4 || !["EPERM","EBUSY","EACCES"].includes(e.code)) throw e;
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50*(i+1));
      }
    }
  }catch(e){
    try{ fs.unlinkSync(tmp); }catch(_){}
    throw e;
  }
}

// 受保護寫入（/api/save、/api/review、--artifact-import 共用）：壞檔不寫、base 對不上不寫、沒管到的欄位原樣保留。
// patch 裡值為 undefined 的鍵 → JSON 會略過 = 刪除該欄位；不想動的欄位就不要放進 patch。
// 同步讀寫：單執行緒下「讀→比對→寫」中間不會插進別的請求。
function writeSidecar(fp, base, patch){
  const cur=readSidecar(fp);
  if(cur.error) return [409, {ok:false, error:"corrupt", detail:cur.error}];
  if((base||null)!==((cur.data && cur.data.updatedAt)||null)) return [409, {ok:false, error:"conflict"}];
  const out=Object.assign({}, cur.data, patch, { updatedAt:new Date().toISOString() });
  try{ writeAtomic(sidecarOf(fp), JSON.stringify(out,null,2)); }catch(e){ return [500, {ok:false, error:e.message}]; }
  return [200, {ok:true, sidecar:sidecarOf(fp), updatedAt:out.updatedAt, review:out.review||null}];
}

module.exports = { sidecarOf, hashOf, readSidecar, writeSidecar, writeAtomic };

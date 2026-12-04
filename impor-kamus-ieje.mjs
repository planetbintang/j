#!/usr/bin/env node
/**
 * Pengimpor CSV kamus ke berkas .ieje di akar repositori.
 * Jalankan hanya pada dataset yang Anda berhak gunakan dan distribusikan.
 * Pemakaian: node impor-kamus-ieje.mjs /jalur/kamus.csv
 * CSV wajib memiliki kolom word; kolom arti/type bersifat opsional.
 */
import fs from "node:fs";
import path from "node:path";
function parseCSV(text) {
  const rows=[]; let row=[], field="", quoted=false;
  for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];
    if(quoted){if(c==='"'&&n==='"'){field+='"';i++;}else if(c==='"')quoted=false;else field+=c;}
    else if(c==='"')quoted=true;else if(c===","){row.push(field);field="";}
    else if(c==="\n"){row.push(field);rows.push(row);row=[];field="";}
    else if(c!=="\r")field+=c;
  }
  if(field.length||row.length){row.push(field);rows.push(row);} return rows;
}
const input=process.argv[2];
if(!input||!fs.existsSync(input)){console.error("Gunakan: node impor-kamus-ieje.mjs /jalur/kamus.csv");process.exit(2);}
const rows=parseCSV(fs.readFileSync(input,"utf8")); if(!rows.length)throw Error("CSV kosong");
const h=rows.shift().map(x=>x.trim().toLowerCase()), wi=h.indexOf("word"), ai=h.indexOf("arti"), ti=h.indexOf("type");
if(wi<0)throw Error("Kolom wajib 'word' tidak ditemukan");
const letter=path.basename(process.cwd()).toLowerCase(), expected=/^[a-z]$/.test(letter)?letter:null;
const counts=new Map();let imported=0,skipped=0;
for(const r of rows){const word=(r[wi]||"").trim().replace(/\s+/g," ");
 if(!word||(expected&&word[0].toLowerCase()!==expected)){skipped++;continue;}
 const key=word.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu,"-").replace(/^-|-$/g,"")||"kata";
 const seq=(counts.get(key)||0)+1;counts.set(key,seq);
 const filename=seq===1?key+".ieje":key+"--"+String(seq).padStart(3,"0")+".ieje";
 const data={format:"planetbintang-kata-ieje/1",kata:word,arti:ai>=0?(r[ai]||"").trim():"",
 kelas_kata_kode:ti>=0?(r[ti]||"").trim():"",bahasa:"Indonesia",sumber_data:path.basename(input),
 status_verifikasi:"perlu-verifikasi-sumber-dan-hak-penggunaan"};
 if(fs.existsSync(filename)){skipped++;continue;}
 fs.writeFileSync(filename,JSON.stringify(data,null,2)+"\n",{flag:"wx"});imported++;
}
console.log(JSON.stringify({repositori:expected||"tanpa-filter",berkas_ditambahkan:imported,baris_dilewati:skipped},null,2));

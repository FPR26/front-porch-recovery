// Usage: node tools/pack-supporter-medallions.mjs /private/medallion-images /private/collection-v1.json
// Keep the output and all clean art out of the public Pages repository.
import fs from 'node:fs';
import path from 'node:path';
const ids=['days-30','days-60','days-90','months-6','months-9','months-18','years-1','years-2','years-3','years-4','years-5-plus'];
const [dir,out]=process.argv.slice(2);
if(!dir || !out) throw Error('Provide the input directory and a private output path.');
const images=Object.fromEntries(ids.map(id=>{
 const data=fs.readFileSync(path.join(dir,id+'.jpg'));
 if(data.length<4 || data.length>330000 || data[0]!==255||data[1]!==216||data.at(-2)!==255||data.at(-1)!==217)throw Error('Invalid or oversized JPEG: '+id);
 return [id,data.toString('base64')];
}));
const doc=JSON.stringify({version:1,images});
if(Buffer.byteLength(doc)>5000000)throw Error('Catalog larger than 5 MB.');
fs.writeFileSync(out,doc,{flag:'wx',mode:0o600});

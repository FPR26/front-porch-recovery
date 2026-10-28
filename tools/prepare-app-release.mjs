// Prepare a release; publishing remains a separate action. No member data is read.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const index=process.argv.indexOf('--version'),version=index<0?'':process.argv[index+1];
if(!version || !/^[A-Za-z0-9.\-]{1,60}$/.test(version))throw Error('Use --version with a release label, for example 2026.10.29.18F');
const manifestPath=path.join(root,'app-version.json'),htmlPath=path.join(root,'index.html'),workerPath=path.join(root,'sw.js');
const previous=JSON.parse(fs.readFileSync(manifestPath,'utf8'));if(previous.version===version)throw Error('Choose a new release label.');
const build=previous.build+1;if(!Number.isSafeInteger(build))throw Error('Invalid build number.');
let html=fs.readFileSync(htmlPath,'utf8'),worker=fs.readFileSync(workerPath,'utf8');
if(!html.includes('name="fpr-app-version"') || !html.includes('name="fpr-app-build"'))throw Error('Missing HTML version metadata.');
html=html.replaceAll(previous.version,version).replace(/(<meta name="fpr-app-build" content=")[0-9]+("\s*\/?>)/,(_match,before,after)=>before+build+after);
const cache=worker.match(/const CACHE_VERSION = 'v(\d+)';/);if(!cache)throw Error('Missing worker cache version.');
worker=worker.replace(cache[0],"const CACHE_VERSION = 'v"+(Number(cache[1])+1)+"';");
fs.writeFileSync(htmlPath,html);fs.writeFileSync(workerPath,worker);fs.writeFileSync(manifestPath,JSON.stringify({version,build})+'\n');
console.log('Prepared '+version+' (build '+build+'). Publish index.html, app-version.json, app-updates.js and sw.js together.');

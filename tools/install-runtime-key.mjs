import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawnSync} from 'node:child_process';import {waitForClipboardKey} from './wait-for-clipboard-key.mjs';import {validateRuntimeKey} from './install-runtime-key-core.mjs';import {preparationError} from './stripe-preparation-error.mjs';
if(!process.argv.includes('--apply')){console.log('Plan only: validate a separate restricted live application key with GET requests, then store it in Supabase Secrets with processing OFF. No purchase, customer, portal session, subscription, webhook activation, database gate or tax setting is changed.');process.exit(0)}
const project='ptmazxslypzslhhcqudn';let key='',privateDirectory;
function powershell(code,input=''){const r=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',code],{input,encoding:'utf8',windowsHide:true,maxBuffer:1024*1024});if(r.status!==0)throw Error('Windows-protected storage operation failed');return r.stdout.trim()}
function checkpointFile(){return path.join(process.env.LOCALAPPDATA,'FrontPorchRecovery','membership-setup.dpapi')}
function load(){const file=checkpointFile();if(!fs.existsSync(file))throw Error('Prepared configuration checkpoint was not found');return JSON.parse(powershell('$s=ConvertTo-SecureString ([Console]::In.ReadToEnd()); $p=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($s); try {[Console]::Write([Runtime.InteropServices.Marshal]::PtrToStringBSTR($p))} finally {[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p)}',fs.readFileSync(file,'utf8')))}
function save(state){const encoded=powershell('$text=[Console]::In.ReadToEnd(); ConvertFrom-SecureString (ConvertTo-SecureString -String $text -AsPlainText -Force)',JSON.stringify(state));fs.writeFileSync(checkpointFile()+'.tmp',encoded);fs.renameSync(checkpointFile()+'.tmp',checkpointFile())}
async function closed(){const r=await fetch('https://'+project+'.supabase.co/functions/v1/membership-live-api',{signal:AbortSignal.timeout(15000),headers:{'Cache-Control':'no-cache'}});if(!r.ok)return false;const s=await r.json();return s.sandbox===false && s.service_ready===false && s.checkout_open===false}
async function get(resource,query={}){
 if(!/^\/(products\/prod_[A-Za-z0-9]+|prices\/price_[A-Za-z0-9]+|billing_portal\/configurations\/bpc_[A-Za-z0-9]+|customers|subscriptions|invoices|checkout\/sessions)$/.test(resource))throw Error('Unsupported runtime verification request');
 const url=new URL('https://api.stripe.com/v1'+resource);url.search=new URLSearchParams(query).toString();const r=await fetch(url,{method:'GET',redirect:'error',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+key,'Stripe-Version':'2025-09-30.clover'}});
 if(!r.ok){let payload;try{payload=await r.json()}catch{}throw preparationError({status:r.status,method:'GET',resource,fields:Object.keys(query),payload,requestId:r.headers.get('request-id')})}return await r.json();
}
try{
 if(process.platform!=='win32')throw Error('Run this on the owner Windows PC');
 const state=load();if(!state.prepared||!state.uploaded)throw Error('Complete live preparation first');if(!await closed())throw Error('Checkout and processing must remain OFF');
 if(state.runtimeKeyStored){console.log('The restricted application key was already stored. Processing and checkout are still OFF; no key was requested or replaced.');process.exit(0)}
 const cli=path.join(os.homedir(),'Documents','Codex','2026-10-19','referenced-chatgpt-conversation-this-is-an','work','supabase-cli','supabase.exe');if(!fs.existsSync(cli))throw Error('Supabase CLI was not found');
 console.log('Use the separate FPR live app key with runtime permissions. Do not copy FPR setup or FPR setup 2.');
 key=await waitForClipboardKey({read:()=>powershell('Get-Clipboard -Raw')});
 const configuration=await validateRuntimeKey({key,state,get,closed,progress:message=>console.log(message)});
 privateDirectory=fs.mkdtempSync(path.join(os.tmpdir(),'fpr-runtime-key-'));process.env.FPR_PRIVATE_DIR=privateDirectory;
 powershell('$p=$env:FPR_PRIVATE_DIR; $acl=Get-Acl -LiteralPath $p; $acl.SetAccessRuleProtection($true,$false); $sid=[Security.Principal.WindowsIdentity]::GetCurrent().User; $rule=New-Object Security.AccessControl.FileSystemAccessRule($sid,"FullControl","ContainerInherit,ObjectInherit","None","Allow"); $acl.AddAccessRule($rule); Set-Acl -LiteralPath $p -AclObject $acl');delete process.env.FPR_PRIVATE_DIR;
 const file=path.join(privateDirectory,'secrets.env');fs.writeFileSync(file,Object.entries(configuration).map(([k,v])=>k+'='+v).join('\n')+'\n');
 const result=spawnSync(cli,['secrets','set','--project-ref',project,'--env-file',file],{encoding:'utf8',windowsHide:true,maxBuffer:1024*1024});key='';
 if(result.status!==0)throw Error('Key upload did not complete. Nothing was enabled. Keep its Stripe display window open to retry.');
 if(!await closed())throw Error('Key uploaded, but disabled-state verification failed; do not enable checkout');
 state.runtimeKeyStored=true;state.runtimeKeyStoredAt=new Date().toISOString();save(state);
 console.log('APP KEY STORED in Supabase Secrets. Processing OFF, checkout CLOSED, webhook still disabled. No payment or subscription was created. Tax, U.S.-only enforcement, receipts and monitoring remain launch gates.');
}catch(error){console.error(error.message);process.exitCode=1}
finally{key='';delete process.env.FPR_PRIVATE_DIR;if(privateDirectory){try{fs.rmSync(path.join(privateDirectory,'secrets.env'),{force:true});fs.rmdirSync(privateDirectory)}catch{console.error('Protected runtime-key temporary-file cleanup needs attention in your Windows temp folder.');process.exitCode=1}}}

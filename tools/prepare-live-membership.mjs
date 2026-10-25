import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawnSync} from 'node:child_process';import {prepare} from './prepare-live-membership-core.mjs';import {readHiddenKey} from './read-hidden-key.mjs';import {waitForClipboardKey} from './wait-for-clipboard-key.mjs';import {preparationError} from './stripe-preparation-error.mjs';
const apply=process.argv.includes('--apply');
if(!apply){console.log('Plan only: prepare one live product, USD $3/month and $25/year prices, a period-end cancellation portal, and a separate DISABLED webhook. Upload IDs/signing secret with live processing=false. No purchases, subscriptions, tax changes, app API-key storage, launch-gate changes, or email/notification settings. Run this Node program with --apply in your terminal to prepare configuration.');process.exit(0)}
const project='ptmazxslypzslhhcqudn',endpoint='https://'+project+'.supabase.co/functions/v1/membership-live-api';
let key=process.env.FPR_SETUP_KEY||'';delete process.env.FPR_SETUP_KEY;
let privateDirectory;
function powershell(code,input=''){const result=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',code],{input,encoding:'utf8',windowsHide:true,maxBuffer:1024*1024});if(result.status!==0)throw Error('Windows-protected storage operation failed');return result.stdout.trim()}
function checkpointFile(){return path.join(process.env.LOCALAPPDATA,'FrontPorchRecovery','membership-setup.dpapi')}
function protect(state){const encoded=powershell('$text=[Console]::In.ReadToEnd(); ConvertFrom-SecureString (ConvertTo-SecureString -String $text -AsPlainText -Force)',JSON.stringify(state));const file=checkpointFile();fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',encoded,{encoding:'utf8'});fs.renameSync(file+'.tmp',file)}
function load(){const file=checkpointFile();if(!fs.existsSync(file))return {};const text=powershell('$s=ConvertTo-SecureString ([Console]::In.ReadToEnd()); $p=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($s); try {[Console]::Write([Runtime.InteropServices.Marshal]::PtrToStringBSTR($p))} finally {[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p)}',fs.readFileSync(file,'utf8'));return JSON.parse(text)}
async function closed(){const r=await fetch(endpoint,{signal:AbortSignal.timeout(15000),headers:{'Cache-Control':'no-cache'}});if(!r.ok)return false;const v=await r.json();return v.sandbox===false && v.service_ready===false && v.checkout_open===false}
async function call(method,resource,data={},idempotency){
 if(!/^\/(account|products|prices|billing_portal\/configurations|webhook_endpoints)(\/[A-Za-z0-9_]+)?$/.test(resource))throw Error('Unsupported provisioning operation');
 const url=new URL('https://api.stripe.com/v1'+resource);const form=new URLSearchParams(Object.entries(data).map(([k,v])=>[k,String(v)]));if(method==='GET')url.search=form.toString();
 const response=await fetch(url,{method,redirect:'error',signal:AbortSignal.timeout(30000),headers:{Authorization:'Bearer '+key,'Stripe-Version':'2025-09-30.clover',...(method==='POST'?{'Content-Type':'application/x-www-form-urlencoded','Idempotency-Key':'fpr-live-prepare-v1-'+idempotency}:{})},...(method==='POST'?{body:form}:{})});
 if(!response.ok){let payload;try{payload=await response.json()}catch{}throw preparationError({status:response.status,method,resource,fields:Object.keys(data),payload,requestId:response.headers.get('request-id')})}return await response.json();
}
try{
 if(process.platform!=='win32')throw Error("This setup uses Windows-protected storage and must run on the owner's Windows PC");
 const cli=process.env.FPR_SUPABASE_CLI || path.join(os.homedir(),'Documents','Codex','2026-10-19','referenced-chatgpt-conversation-this-is-an','work','supabase-cli','supabase.exe');
 if(!fs.existsSync(cli))throw Error('Supabase CLI was not found');
 if(!key){console.log('Prepare live Stripe objects with payments CLOSED. No purchase or subscription is created. The setup key is not saved or uploaded.');key=process.argv.includes('--clipboard')?await waitForClipboardKey({read:()=>powershell('Get-Clipboard -Raw')}):await readHiddenKey()}
 if(!/^(sk|rk)_live_[A-Za-z0-9]+$/.test(key))throw Error('A live Stripe setup key is required; test keys are rejected');
 const state=load();const configuration=await prepare({call,state,persist:async s=>protect(s),closed,progress:message=>console.error(message)});
 // This key is only for object preparation and is NEVER sent to Supabase or saved.
 key='';
 if(state.uploaded){console.log('Previously uploaded disabled configuration verified. No settings were uploaded again.');process.exit(0)}
 privateDirectory=fs.mkdtempSync(path.join(os.tmpdir(),'fpr-live-setup-'));
 process.env.FPR_PRIVATE_DIR=privateDirectory;
 powershell('$p=$env:FPR_PRIVATE_DIR; $acl=Get-Acl -LiteralPath $p; $acl.SetAccessRuleProtection($true,$false); $sid=[Security.Principal.WindowsIdentity]::GetCurrent().User; $rule=New-Object Security.AccessControl.FileSystemAccessRule($sid,"FullControl","ContainerInherit,ObjectInherit","None","Allow"); $acl.AddAccessRule($rule); Set-Acl -LiteralPath $p -AclObject $acl');
 delete process.env.FPR_PRIVATE_DIR;
 const envfile=path.join(privateDirectory,'secrets.env');fs.writeFileSync(envfile,Object.entries(configuration).map(([k,v])=>k+'='+v).join('\n')+'\n');
 const result=spawnSync(cli,['secrets','set','--project-ref',project,'--env-file',envfile],{encoding:'utf8',windowsHide:true,maxBuffer:1024*1024});
 if(result.status!==0)throw Error('Supabase configuration upload did not complete. Objects/signing secret are saved in your Windows-protected checkpoint; sign in to the CLI in this terminal and rerun.');
 state.uploaded=true;protect(state);
 if(!await closed())throw Error('Configuration uploaded, but public disabled-state verification failed. Do not enable checkout; inspect deployment status.');
 console.log('PREPARATION COMPLETE: live catalog/portal configured, live webhook DISABLED, runtime processing OFF. Setup key was not stored or uploaded. Restricted app key, tax/receipts, monitoring and explicit launch approval remain pending.');
}catch(error){console.error(error.message);process.exitCode=1}
finally{key='';delete process.env.FPR_SETUP_KEY;delete process.env.FPR_PRIVATE_DIR;if(privateDirectory){try{fs.rmSync(path.join(privateDirectory,'secrets.env'),{force:true});fs.rmdirSync(privateDirectory)}catch{console.error('Protected temporary-file cleanup failed; inspect the fpr-live-setup directory in your Windows temp folder.');process.exitCode=1}}}

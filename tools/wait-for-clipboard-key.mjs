// Explicit owner-run handoff: inspect local clipboard until it contains a live setup key.
// No clipboard content, key length, or rejected value is printed or persisted.
export async function waitForClipboardKey({read,output=process.stdout,now=()=>Date.now(),sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),timeout=180000}){
 output.write('Copy the live Stripe key in Stripe now. This tool will detect it automatically. Do not paste into the terminal or press Enter. Waiting up to 3 minutes.\n');
 const started=now();
 while(now()-started<timeout){
  let value='';try{value=String(await read()).trim()}catch{/* Clipboard busy or non-text: retry without revealing content. */}
  if(value.length<=32768 && /^(sk|rk)_live_[A-Za-z0-9]+$/.test(value)){output.write('Live key received privately. Starting preparation with payments CLOSED.\n');return value}
  value='';await sleep(1500);
 }
 throw Error('No live Stripe key was detected. Nothing was sent to Stripe. Run again when its Copy button is available.');
}

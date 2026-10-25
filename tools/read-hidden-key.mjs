// Raw terminal entry: no echo, command arguments, history, or output buffering of the key.
export function readHiddenKey(input=process.stdin,output=process.stdout){
 if(input.isTTY!==true || output.isTTY!==true || typeof input.setRawMode!=='function')return Promise.reject(Error('Run setup in an interactive terminal so the key can be entered privately'));
 return new Promise((resolve,reject)=>{
  let answer='',escape='',done=false,oversized=false;const previousRaw=input.isRaw===true;
  function cleanup(){input.removeListener('data',onData);input.removeListener('end',onEnd);input.removeListener('error',onError);input.setRawMode(previousRaw);input.pause();output.write('\n')}
  function finish(error){if(done)return;done=true;cleanup();if(error){answer='';reject(error)}else{const value=answer.trim();answer='';resolve(value)}}
  function onEnd(){finish(Error('Key entry closed before setup'))}
  function onError(){finish(Error('Private terminal input failed'))}
  function onData(chunk){for(const char of chunk.toString('utf8')){
   if(char==='\x03'){finish(Error('Setup canceled before Stripe configuration'));return}
   if(escape){escape+=char;if(escape.length>32 || (escape.length>2 && /[A-Za-z~]/.test(char)))escape='';continue}
   if(char==='\x1b'){escape=char;continue}
   if(char==='\r'||char==='\n'){finish(oversized?Error('Pasted input exceeds 32,768 characters. Copy only the Stripe key value.'):undefined);return}
   if(char==='\x7f'||char==='\x08'){answer=answer.slice(0,-1);continue}
   if(char==='\x15'){answer='';oversized=false;continue}
   if(char==='\x04'){onEnd();return}
   if(char>=' ' && !oversized){if(answer.length>=32768){answer='';oversized=true;continue}answer+=char}
  }}
  input.setRawMode(true);input.on('data',onData);input.once('end',onEnd);input.once('error',onError);
  output.write('Paste your live Stripe setup key (hidden), then press Enter: ');input.resume();
 });
}

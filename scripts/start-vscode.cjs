/** Use the Node runtime already included in desktop VS Code; no separate Node install. */
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const net=require('node:net');
async function start(){
 if(Number(process.versions.node.split('.')[0])<24){console.error('Please update desktop VS Code, then press F5 again. This project needs its included Node 24+ runtime.');process.exitCode=1;return;}
 const flag=process.argv.indexOf('--port'),requested=Number(flag>=0?process.argv[flag+1]:process.env.PORT||8810);
 if(!Number.isInteger(requested)||requested<1024||requested>65520)throw new Error('Invalid preview port.');
 let port=requested;
 for(;port<requested+10;port++){
  try{const response=await fetch(`http://127.0.0.1:${port}/api/health`,{signal:AbortSignal.timeout(500)});const status=await response.json();if(response.ok&&Array.isArray(status.outlets)){console.log(`Switchboard local preview: http://127.0.0.1:${port}`);return;}}catch{}
  const free=await new Promise(resolve=>{const probe=net.createServer();probe.once('error',()=>resolve(false));probe.listen(port,'127.0.0.1',()=>probe.close(()=>resolve(true)));});
  if(free)break;
 }
 if(port>=requested+10)throw new Error('The local preview ports are busy. Close an older preview and press F5 again.');
 const program=path.resolve(__dirname,'../code/switchboard-touch/scripts/dev.mjs');
 process.env.SWITCHBOARD_HTTP_TRANSPORT??='native';process.argv=[process.execPath,program,'--port',String(port)];await import(pathToFileURL(program).href);
}
start().catch(error=>{console.error(`Unable to start the switchboard: ${error.message}`);process.exitCode=1;});

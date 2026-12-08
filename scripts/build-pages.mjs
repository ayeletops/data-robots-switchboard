import {readFile,writeFile,mkdir,readdir,copyFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=path.join(root,'code/switchboard-touch/public');
const output=path.join(root,'docs/site');
const api='https://switchboard-web-eight.vercel.app/api/';
await rm(output,{recursive:true,force:true});await mkdir(output,{recursive:true});
async function copy(from,to){
  for(const entry of await readdir(from,{withFileTypes:true})){
    if(entry.name.startsWith('.'))continue;
    const input=path.join(from,entry.name),target=path.join(to,entry.name);
    if(entry.isDirectory()){await mkdir(target,{recursive:true});await copy(input,target);continue;}
    if(!entry.isFile())continue;
    if(/\.(?:html|js|css)$/.test(entry.name)){
      let content=await readFile(input,'utf8');
      content=content.replace(/(["'`])\/api\//g,(_,quote)=>quote+api);
      content=content.replace(/(["'`])\/(audio\/[^"'`]+|[\w.-]+\.(?:js|css|svg)(?:\?[^"'`]*)?)(["'`])/g,(_,quote,url,end)=>quote+'./'+url+end);
      await writeFile(target,content);
    }else await copyFile(input,target);
  }
}
await copy(source,output);
const index=(await readFile(path.join(output,'index.html'),'utf8')).replace('<head>','<head><base href="./site/">');
await writeFile(path.join(root,'docs/index.html'),index);
await writeFile(path.join(root,'docs/.nojekyll'),'');
console.log('Built docs/index.html and docs/site for GitHub Pages; API uses the hosted news service.');

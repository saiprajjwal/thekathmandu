import {promises as fs} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const output=path.resolve(root,process.argv[2]||'dist');
if(output===root||output===path.dirname(root))throw new Error('Refusing to replace source directory');
const stage=output+'.stage';
await fs.rm(stage,{recursive:true,force:true});await fs.mkdir(stage,{recursive:true});
await fs.cp(path.join(root,'public'),stage,{recursive:true});
const digest=s=>createHash('sha256').update(s).digest('hex').slice(0,16);
const assetMap={};
async function fingerprintAssets(dir){for(const item of await fs.readdir(dir,{withFileTypes:true})){const old=path.join(dir,item.name);if(item.isDirectory())await fingerprintAssets(old);else if(/\.(glb|bin)$/.test(item.name)){const bytes=await fs.readFile(old),ext=path.extname(item.name),name=item.name.slice(0,-ext.length)+'.'+digest(bytes)+ext,next=path.join(dir,name);assetMap['/'+path.relative(stage,old).split(path.sep).join('/')]='/'+path.relative(stage,next).split(path.sep).join('/');await fs.rename(old,next);}}}
await fingerprintAssets(path.join(stage,'assets'));
await fs.writeFile(path.join(stage,'asset-map.json'),JSON.stringify(Object.fromEntries(Object.entries(assetMap).sort()),null,2)+'\n');
const modules=new Map(),moduleSources=new Map(),moduleOutputs=new Map();
for(const name of (await fs.readdir(path.join(root,'src/modules'))).filter(n=>n.endsWith('.js')).sort())moduleSources.set(name,await fs.readFile(path.join(root,'src/modules',name),'utf8'));
function buildModule(name,visiting=new Set()){
  if(modules.has(name))return modules.get(name);
  if(visiting.has(name))throw new Error('Module cycle needs a bundler: '+name);
  const next=new Set(visiting);next.add(name);
  const code=moduleSources.get(name).replace(/(from\s+["'])\.\/([^"']+\.js)(["'])/g,(all,start,dependency,end)=>moduleSources.has(dependency)?start+'./'+buildModule(dependency,next)+end:all);
  const built=name.replace(/\.js$/,'.'+digest(code)+'.js');modules.set(name,built);moduleOutputs.set(built,code);return built;
}
for(const name of moduleSources.keys())buildModule(name);
for(const [built,code]of moduleOutputs)await fs.writeFile(path.join(stage,built),code);
let code=await fs.readFile(path.join(root,'src/application.js'),'utf8');
for(const [name,built] of modules)code=code.replaceAll('../'+name,'../'+built);
const entry='assets/application.'+digest(code)+'.js';
await fs.mkdir(path.join(stage,'assets'),{recursive:true});await fs.writeFile(path.join(stage,entry),code);
const style=await fs.readFile(path.join(root,'src/intro-polish.css'),'utf8');
const styleName='presentation.'+digest(style)+'.css';await fs.writeFile(path.join(stage,styleName),style);
const platformStyle=await fs.readFile(path.join(root,'src/platform.css'),'utf8');
const platformStyleName='platform.'+digest(platformStyle)+'.css';await fs.writeFile(path.join(stage,platformStyleName),platformStyle);
let html=await fs.readFile(path.join(root,'src/index.html'),'utf8');
html=html.replace('__APP_ENTRY__','/'+entry).replace('/intro-polish.css','/'+styleName).replace('__PLATFORM_STYLE__','/'+platformStyleName);
await fs.writeFile(path.join(stage,'index.html'),html);
const entries=[];
async function walk(dir){for(const item of (await fs.readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){const p=path.join(dir,item.name);if(item.isDirectory())await walk(p);else {const bytes=await fs.readFile(p);entries.push({path:path.relative(stage,p).split(path.sep).join('/'),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});}}}
await walk(stage);
const manifest={schema:1,entry,units:{metresPerWorldUnit:12,rendererUp:'Y',blenderUp:'Z'},assetMap,files:entries};
await fs.writeFile(path.join(stage,'release-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
if(await fs.stat(output).catch(()=>null)){
  const backup=output+'.previous';await fs.rm(backup,{recursive:true,force:true});await fs.rename(output,backup);
}
await fs.rename(stage,output);
console.log(JSON.stringify({output,files:entries.length,bytes:entries.reduce((a,f)=>a+f.bytes,0),entry}));

import {promises as fs} from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../dist');
const manifest=JSON.parse(await fs.readFile(path.join(root,'release-manifest.json'))),map=JSON.parse(await fs.readFile(path.join(root,'asset-map.json')));
for(const file of manifest.files){const data=await fs.readFile(path.join(root,file.path));if(data.length!==file.bytes||createHash('sha256').update(data).digest('hex')!==file.sha256)throw Error('Digest mismatch: '+file.path);if(file.path.endsWith('.js'))for(const match of data.toString().matchAll(/(?:from\s*|import\s*)["'](\.[^"']+)["']/g)){await fs.access(path.resolve(root,path.dirname(file.path),match[1]));}}
for(const target of Object.values(map))await fs.access(path.join(root,target));
const html=await fs.readFile(path.join(root,'index.html'),'utf8');for(const match of html.matchAll(/(?:src|href)=["'](\/[^"'#]+)["']/g))await fs.access(path.join(root,match[1]));
console.log(JSON.stringify({verifiedFiles:manifest.files.length,fingerprintedModels:Object.keys(map).length,entry:manifest.entry}));

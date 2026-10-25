import {promises as fs} from 'node:fs';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const files=[path.join(root,'src/application.js'),...(await fs.readdir(path.join(root,'src/modules'))).filter(n=>n.endsWith('.js')).map(n=>path.join(root,'src/modules',n))];
for(const file of files){const r=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});if(r.status){process.stderr.write(r.stderr);process.exit(r.status);}}
const landmarks=JSON.parse(await fs.readFile(path.join(root,'public/data/landmarks.json'),'utf8'));
const ids=landmarks.landmarks.map(l=>l.id);if(new Set(ids).size!==ids.length)throw new Error('Duplicate landmark IDs');
console.log('Syntax and landmark-ID checks passed:',files.length,'source modules');

import {createHash} from 'node:crypto';
const base=new URL(process.argv[2]);
const manifestResponse=await fetch(new URL('release-manifest.json',base));
if(!manifestResponse.ok)throw Error('Manifest HTTP '+manifestResponse.status);
const manifest=await manifestResponse.json(),files=[...manifest.files],errors=[];let checked=0,bytes=0;
await Promise.all(Array.from({length:4},async()=>{
 while(files.length){const file=files.shift(),url=new URL(file.path,base);if(url.origin!==base.origin)throw Error('Unexpected asset origin');
  try{const response=await fetch(url);if(!response.ok)throw Error('HTTP '+response.status);const data=Buffer.from(await response.arrayBuffer());if(data.length!==file.bytes||createHash('sha256').update(data).digest('hex')!==file.sha256)throw Error('Digest mismatch');checked++;bytes+=data.length;}
  catch(error){errors.push({path:file.path,error:error.message});}
 }
}));
console.log(JSON.stringify({base:base.href,entry:manifest.entry,checked,bytes,errors},null,2));if(errors.length)process.exitCode=1;

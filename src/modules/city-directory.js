export const cityCategories={area:'Neighbourhoods',bridge:'Footbridges',mall:'Malls & shopping centres',food:'Food & cafés',shop:'Shops',cinema:'Cinema & theatres'};
// Malls are shops in the map data; this picks out malls, shopping centres and department stores.
export const isMall=p=>p.category==='shop'&&(/^bhat-?bhateni super/i.test(p.name||'')||!/samsung|jewell?ery|store$|meat|cold store/i.test(p.name||'')&&(p.kind==='mall'||/\b(mall|shopping cent(er|re)|trade cent(er|re)|city centre|bishal bazaar)\b/i.test(p.name||'')));
// The map lists some malls more than once (each entrance or block); keep one per name.
const oncePerName=list=>{const seen=new Set();return list.filter(p=>{const k=(p.name||'').toLowerCase().replace(/[^a-z]/g,'').replace(/centre$/,'center');if(seen.has(k))return false;seen.add(k);return true;});};
export function searchCityPlaces(data,{query='',category='',area=''}={}){
 const words=query.normalize('NFKC').trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
 const found=[...data.areas,...data.places].filter(p=>(!category||(category==='mall'?isMall(p):p.category===category))&&(!area||p.area===area||p.id===area)&&words.every(w=>[p.name,p.local,p.kind,p.cuisine,...(p.aliases||[])].join(' ').normalize('NFKC').toLocaleLowerCase().includes(w)));
 return category==='mall'?oncePerName(found):found;
}
export function safeWebsite(value){try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:null;}catch{return null;}}
export function closestRoad(point,roads,maxDistance=.9){
 let best=null;
 for(const road of roads)for(let i=1;i<road.points.length;i++){
  const a=road.points[i-1],b=road.points[i],dx=b.x-a.x,dz=b.z-a.z,d=dx*dx+dz*dz;if(!d)continue;
  const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.z-a.z)*dz)/d)),x=a.x+t*dx,z=a.z+t*dz,distance=Math.hypot(x-point.x,z-point.z);
  if(distance<maxDistance&&(!best||distance<best.distance))best={x,z,distance,road:road.name};
 }return best;
}
// Only decorate an existing facade facing a mapped commercial road; never add a building.
export function planStorefronts(houses,roads,limit=320){
 const result=[],grid=new Map(),cell=2;
 for(const road of roads)for(let i=1;i<road.points.length;i++){
  const a=road.points[i-1],b=road.points[i],segment={name:road.name,points:[a,b]};
  for(let x=Math.floor((Math.min(a.x,b.x)-.65)/cell);x<=Math.floor((Math.max(a.x,b.x)+.65)/cell);x++)for(let z=Math.floor((Math.min(a.z,b.z)-.65)/cell);z<=Math.floor((Math.max(a.z,b.z)+.65)/cell);z++){const key=x+','+z;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(segment);}
 }
 for(let i=0;i<houses.length/8;i++){
  const k=i*8,x=houses[k],z=houses[k+1],w=houses[k+2],d=houses[k+3],angle=houses[k+4];
  if(x< -20||x>310||z< -190||z>130||w<.24||d<.15||w>5||d>5||houses[k+5]<.22)continue;
  const c=Math.cos(angle),s=Math.sin(angle),faces=[{nx:s,nz:c,extent:d/2,width:w},{nx:-s,nz:-c,extent:d/2,width:w},{nx:c,nz:-s,extent:w/2,width:d},{nx:-c,nz:s,extent:w/2,width:d}];let best=null;
  for(const face of faces){if(face.width<.24)continue;const fx=x+face.nx*(face.extent+.009),fz=z+face.nz*(face.extent+.009),near=closestRoad({x:fx,z:fz},grid.get(Math.floor(fx/cell)+','+Math.floor(fz/cell))||[],.65);
   if(!near||near.distance<.055||(near.x-fx)*face.nx+(near.z-fz)*face.nz<0)continue;
   if(!best||near.distance<best.distance)best={index:i,x:fx,z:fz,nx:face.nx,nz:face.nz,width:Math.min(face.width*.88,.65),height:Math.min(.27,houses[k+5]*.75),road:near.road,distance:near.distance};
  }if(best)result.push(best);
 }
 // Stable coverage across the city instead of filling the entire budget on one road.
 result.sort((a,b)=>((a.index*2654435761)>>>0)-((b.index*2654435761)>>>0));return result.slice(0,limit);
}

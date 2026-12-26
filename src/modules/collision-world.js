import {insideFootprint,legacyPalaceGround} from './district-layout.js';
export function insideRotatedBuilding(x,z,y,building,margin=.025){
  const dx=x-building.x,dz=z-building.z,c=Math.cos(building.angle),s=Math.sin(building.angle);
  return Math.abs(c*dx-s*dz)<building.width*.5+margin&&Math.abs(s*dx+c*dz)<building.depth*.5+margin&&y>building.base-.02&&y<building.base+building.height+margin;
}
export function triangleHeight(x,z,t){
  const ax=t[0],az=t[1],ay=t[2],bx=t[3],bz=t[4],by=t[5],cx=t[6],cz=t[7],cy=t[8];
  const den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(den)<1e-10)return null;
  const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/den,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/den,w=1-u-v;
  if(u<-.0001||v<-.0001||w<-.0001)return null;return u*ay+v*by+w*cy;
}
export function circleTouchesBox(cx,cz,r,minX,minZ,maxX,maxZ){
  const dx=Math.max(minX-cx,0,cx-maxX),dz=Math.max(minZ-cz,0,cz-maxZ),farX=Math.max(Math.abs(cx-minX),Math.abs(cx-maxX)),farZ=Math.max(Math.abs(cz-minZ),Math.abs(cz-maxZ));
  return dx*dx+dz*dz<=r*r&&farX*farX+farZ*farZ>=r*r;
}
export function diskTouchesBox(cx,cz,r,minX,minZ,maxX,maxZ){
  const dx=Math.max(minX-cx,0,cx-maxX),dz=Math.max(minZ-cz,0,cz-maxZ);
  return dx*dx+dz*dz<=r*r;
}
const legacyPalaceCollider=id=>/^Narayanhiti_(?!Main$|Wing_)/.test(id)||/^NH_Gate/.test(id);
export class CollisionWorld {
  constructor(city,streamer,walkMasks,terrain){this.city=city;this.streamer=streamer;this.walkMasks=walkMasks;this.terrain=terrain;this.chunkGrid=null;this.loadedRects=[];this.lastRefresh=0;this.cache=new Map();this.detailedGrid=new Map();this.surfaceGrid=new Map();this.revision=0;this.buildingGrid=new Map();this.indexedChunks=new Set();this.indexedNeighborhoods=new Set();this.indexedData=null;this.emptyCandidates=[];this.walkGrid=new Map();this.pedestrianCache=new Map();this.emptyCells=new Map();}
  loadWalkSurfaces(records){
    this.walkGrid.clear();
    for(const record of records)for(const triangle of record.triangles){
      const xs=[triangle[0],triangle[3],triangle[6]],zs=[triangle[1],triangle[4],triangle[7]],item={triangle,source:record.source};
      for(let x=Math.floor(Math.min(...xs)/.5);x<=Math.floor(Math.max(...xs)/.5);x++)for(let z=Math.floor(Math.min(...zs)/.5);z<=Math.floor(Math.max(...zs)/.5);z++){
        const key=x+','+z;if(!this.walkGrid.has(key))this.walkGrid.set(key,[]);this.walkGrid.get(key).push(item);
      }
    }
  }
  walkSurfaceAt(x,z,ceiling=Infinity){
    let best=null;
    for(const item of this.walkGrid.get(Math.floor(x/.5)+','+Math.floor(z/.5))||[]){const y=triangleHeight(x,z,item.triangle);if(y!==null&&y<=ceiling&&(!best||y>best.height))best={height:y,source:item.source};}
    return best;
  }
  findWalkStart(source,preferred){
    const seen=new Set();let best=null,distance=Infinity;
    for(const cell of this.walkGrid.values())for(const item of cell){
      if(seen.has(item)||item.source!==source)continue;seen.add(item);const t=item.triangle;
      const x=(t[0]+t[3]+t[6])/3,z=(t[1]+t[4]+t[7])/3,y=(t[2]+t[5]+t[8])/3;
      const d=(x-preferred[0])**2+(z-preferred[1])**2;if(d>=distance)continue;
      if([[0,0],[.025,0],[-.025,0],[0,.025],[0,-.025]].some(([dx,dz])=>this.walkBlocked(x+dx,z+dz,y+.15,y)))continue;
      best={x,z,y};distance=d;
    }return best;
  }
  walkHeight(x,z,ceiling=Infinity){const support=this.walkSurfaceAt(x,z,ceiling);return support? support.height:this.surfaceHeight(x,z,ceiling);}
  walkBlocked(x,z,y,feet){return this.query(x,z,y,this.walkSurfaceAt(x,z,feet+.045));}
  walkClearSegment(from,to,margin=.025,eyeHeight=.15){
    const steps=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z)/.02));
    for(let i=0;i<=steps;i++){
      const t=i/steps,x=from.x+(to.x-from.x)*t,y=from.y+(to.y-from.y)*t,z=from.z+(to.z-from.z)*t;
      for(const [dx,dz]of [[0,0],[margin,0],[-margin,0],[0,margin],[0,-margin]])if(this.walkBlocked(x+dx,z+dz,y,y-eyeHeight))return false;
    }return true;
  }
  loadSurfaces(triangles){for(const t of triangles){const xs=[t[0],t[3],t[6]],zs=[t[1],t[4],t[7]];for(let x=Math.floor(Math.min(...xs)/.5);x<=Math.floor(Math.max(...xs)/.5);x++)for(let z=Math.floor(Math.min(...zs)/.5);z<=Math.floor(Math.max(...zs)/.5);z++){const key=x+','+z;if(!this.surfaceGrid.has(key))this.surfaceGrid.set(key,[]);this.surfaceGrid.get(key).push(t);}}}
  // A district's own ground (asphalt, brick lanes, paving, the Swayambhu hill) as walkable surface while it is
  // loaded: people, vehicles and the walking camera stand on what is drawn, not on the terrain underneath.
  addSurfaceSet(id,triangles){this.removeSurfaceSet(id);const cells=[];for(const t of triangles){t.set=id;const x0=Math.floor(Math.min(t[0],t[3],t[6])/.5),x1=Math.floor(Math.max(t[0],t[3],t[6])/.5),z0=Math.floor(Math.min(t[1],t[4],t[7])/.5),z1=Math.floor(Math.max(t[1],t[4],t[7])/.5);for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const key=x+','+z;let list=this.surfaceGrid.get(key);if(!list)this.surfaceGrid.set(key,list=[]);list.push(t);cells.push(key);}}(this.surfaceSets||(this.surfaceSets=new Map())).set(id,new Set(cells));this.revision++;this.pedestrianCache?.clear?.();}
  removeSurfaceSet(id){const cells=this.surfaceSets?.get(id);if(!cells)return;for(const key of cells){const list=this.surfaceGrid.get(key);if(!list)continue;const kept=list.filter(t=>t.set!==id);kept.length?this.surfaceGrid.set(key,kept):this.surfaceGrid.delete(key);}this.surfaceSets.delete(id);this.revision++;this.pedestrianCache?.clear?.();}
  surfaceHeight(x,z,ceiling=Infinity){let height=this.terrain.heightAt(x,z);for(const triangle of this.surfaceGrid.get(Math.floor(x/.5)+','+Math.floor(z/.5))||[]){const y=triangleHeight(x,z,triangle);if(y!==null&&y<=ceiling&&y>height)height=y;}const support=this.walkSurfaceAt(x,z,ceiling);return support?Math.max(height,support.height):height;}
  loadDetailed(records){this.revision++;this.emptyCells.clear();for(const item of records){if(this.legacyPalaceReplaced&&legacyPalaceCollider(item.id))continue;const b=item.bounds;for(let x=Math.floor(b[0]/4);x<=Math.floor(b[3]/4);x++)for(let z=Math.floor(b[1]/4);z<=Math.floor(b[4]/4);z++){const key=x+','+z;if(!this.detailedGrid.has(key))this.detailedGrid.set(key,[]);this.detailedGrid.get(key).push(item);}}this.cache.clear();}
  clearLegacyPalace(){this.legacyPalaceReplaced=true;for(const [key,items]of this.detailedGrid)this.detailedGrid.set(key,items.filter(item=>!legacyPalaceCollider(item.id)));this.revision++;this.cache.clear();}
  // A conservative empty-space proof. Occupied or uncertain cells fall back to
  // the original detailed checks, including walk-mask pixels and vertical levels.
  emptyCell(x,z){
    if(!this.chunkGrid||!this.walkMasks.masks)return false;
    const cx=Math.floor(x*4),cz=Math.floor(z*4),key=cx>=-1048576&&cx<1048576&&cz>=-1048576&&cz<1048576?(cx+1048576)*2097152+cz+1048576:cx+','+cz;
    if(this.emptyCells.has(key))return this.emptyCells.get(key);
    const minX=cx/4,minZ=cz/4,maxX=minX+.25,maxZ=minZ+.25;
    let empty=true;
    const overlaps=(a,b,c,d)=>maxX>=a&&minX<=c&&maxZ>=b&&minZ<=d;
    const seen=new Set();
    for(const px of [minX,maxX])for(const pz of [minZ,maxZ])for(const i of this.buildingCandidates(px,pz)){
      if(seen.has(i))continue;seen.add(i);const k=i*8,h=this.city.H,w=h[k+2],d=h[k+3];if(w<=0||d<=0)continue;
      const c=Math.abs(Math.cos(h[k+4])),s=Math.abs(Math.sin(h[k+4])),ex=c*(w/2+.025)+s*(d/2+.025),ez=s*(w/2+.025)+c*(d/2+.025);
      if(overlaps(h[k]-ex,h[k+1]-ez,h[k]+ex,h[k+1]+ez)){empty=false;break;}
    }
    if(empty)for(let gx=Math.floor(minX/4);gx<=Math.floor(maxX/4);gx++)for(let gz=Math.floor(minZ/4);gz<=Math.floor(maxZ/4);gz++)for(const item of this.detailedGrid.get(gx+','+gz)||[]){const b=item.bounds;if(overlaps(b[0]-.02,b[1]-.02,b[3]+.02,b[4]+.02)){empty=false;break;}}
    if(empty)for(const mask of this.walkMasks.masks){
      if(!overlaps(mask.x0,mask.z0,mask.x1,mask.z1))continue;
      // Include boundary pixels. Checking extra pixels is conservative.
      const x0=Math.max(0,Math.floor((minX-mask.x0)/mask.res)),x1=Math.min(mask.w-1,Math.floor((maxX-mask.x0)/mask.res));
      const z0=Math.max(0,Math.floor((minZ-mask.z0)/mask.res)),z1=Math.min(Math.ceil((mask.z1-mask.z0)/mask.res)-1,Math.floor((maxZ-mask.z0)/mask.res));
      for(let rz=z0;rz<=z1&&empty;rz++)for(let rx=x0;rx<=x1;rx++){const i=rz*mask.w+rx;if((mask.bits[i>>3]>>(i&7))&1){empty=false;break;}}
    }
    if(this.emptyCells.size>100000)this.emptyCells.clear();this.emptyCells.set(key,empty);return empty;
  }
  beginFrame(){this.pedestrianCache.clear();}
  pedestrianBlocked(x,z){
    if(this.emptyCell(x,z))return false;
    let row=this.pedestrianCache.get(x);if(!row)this.pedestrianCache.set(x,row=new Map());
    if(row.has(z))return row.get(z);
    const result=this.blocked(x,z,this.surfaceHeight(x,z,this.terrain.heightAt(x,z)+1)+.08);row.set(z,result);return result;
  }
  refresh(){
    if(!this.city.H||!this.city.meta)return;
    const now=performance.now();if(this.chunkGrid&&this.indexedData===this.city.H&&now-this.lastRefresh<750)return;this.lastRefresh=now;
    if(this.indexedData!==this.city.H){this.emptyCells.clear();this.chunkGrid=null;this.buildingGrid.clear();this.indexedChunks.clear();this.indexedNeighborhoods.clear();this.indexedData=this.city.H;this.cache.clear();}
    if(!this.chunkGrid){this.revision++;this.chunkGrid=new Map();for(const c of this.city.meta.chunks){const key=Math.floor(c.cx/50)+','+Math.floor(c.cz/50);if(!this.chunkGrid.has(key))this.chunkGrid.set(key,[]);this.chunkGrid.get(key).push(c);}}
    this.loadedRects=this.streamer.loadedRects();
    const signature=JSON.stringify(this.loadedRects);if(signature!==this.emptyRectSignature){this.emptyCells.clear();this.emptyRectSignature=signature;}
    this.cache.clear();
  }
  // Lazily subdivide the existing broad phase. Every rotated footprint is
  // inserted into all cells it touches, so edges and clearance margins survive.
  buildingCandidates(x,z){
    if(!this.chunkGrid)return this.emptyCandidates;
    const data=this.city.H,cx=Math.floor(x/50),cz=Math.floor(z/50);
    const neighborhood=cx+','+cz;
    if(!this.indexedNeighborhoods.has(neighborhood)){
      this.indexedNeighborhoods.add(neighborhood);
      for(let gx=cx-1;gx<=cx+1;gx++)for(let gz=cz-1;gz<=cz+1;gz++)for(const chunk of this.chunkGrid.get(gx+','+gz)||[]){
        if(this.indexedChunks.has(chunk))continue;
        this.indexedChunks.add(chunk);
        for(let i=chunk.offset;i<chunk.offset+chunk.count;i++){
          const k=i*8,w=data[k+2],d=data[k+3];if(w<=0||d<=0)continue;
          const c=Math.abs(Math.cos(data[k+4])),s=Math.abs(Math.sin(data[k+4]));
          const ex=c*(w/2+.16)+s*(d/2+.16),ez=s*(w/2+.16)+c*(d/2+.16);
          for(let bx=Math.floor((data[k]-ex)/2);bx<=Math.floor((data[k]+ex)/2);bx++)for(let bz=Math.floor((data[k+1]-ez)/2);bz<=Math.floor((data[k+1]+ez)/2);bz++){
            const key=bx+','+bz;let cell=this.buildingGrid.get(key);if(!cell)this.buildingGrid.set(key,cell=[]);cell.push(i);
          }
        }
      }
    }
    return this.buildingGrid.get(Math.floor(x/2)+','+Math.floor(z/2))||this.emptyCandidates;
  }
  blocked(x,z,y){
    if(this.emptyCell(x,z))return false;
    const qx=Math.round(x*40),qz=Math.round(z*40),qy=Math.round(y*10);
    // Exact 53-bit packing of the existing quantized key avoids strings in the
    // hottest footprint-sampling path. Unbounded coordinates retain the fallback.
    const key=qx>=-1048576&&qx<1048576&&qz>=-1048576&&qz<1048576&&qy>=-1024&&qy<1024
      ?(qx+1048576)*4294967296+(qz+1048576)*2048+qy+1024
      :qx+','+qz+','+qy;
    if(this.cache.has(key))return this.cache.get(key);
    const result=this.query(x,z,y);if(this.cache.size>50000)this.cache.clear();this.cache.set(key,result);return result;
  }
  query(x,z,y,walkSurface=null){
    const ground=this.terrain.heightAt(x,z);
    const detailed=this.loadedRects.some(r=>x>=r.minX&&x<=r.maxX&&z>=r.minZ&&z<=r.maxZ);
    for(const item of this.detailedGrid.get(Math.floor(x/4)+','+Math.floor(z/4))||[]){const b=item.bounds;if(x>b[0]-.02&&x<b[3]+.02&&z>b[1]-.02&&z<b[4]+.02&&y>b[2]-.02&&y<b[5]+.04&&(!item.footprint||insideFootprint(x,z,item.footprint))&&!(walkSurface?.source===item.id&&y>walkSurface.height+.025))return true;}
    if(!walkSurface&&detailed&&y<ground+.7&&this.walkMasks.blocked(x,z)&&!(this.legacyPalaceReplaced&&legacyPalaceGround(x,z)))return true;
    if(!this.chunkGrid)return false;
    const data=this.city.H;
    for(const i of this.buildingCandidates(x,z)){
      const k=i*8,w=data[k+2],d=data[k+3];if(w<=0||d<=0)continue;
      const dx=x-data[k],dz=z-data[k+1],cos=Math.cos(data[k+4]),sin=Math.sin(data[k+4]);
      if(Math.abs(cos*dx-sin*dz)<w*.5+.025&&Math.abs(sin*dx+cos*dz)<d*.5+.025&&y>data[k+6]-.02&&y<data[k+6]+data[k+5]+.025)return true;
    }
    return false;
  }
  clearanceHeight(x,z,minimum=0){
    let height=Math.max(minimum,this.terrain.heightAt(x,z)+.25);
    for(const item of this.detailedGrid.get(Math.floor(x/4)+','+Math.floor(z/4))||[]){const b=item.bounds;if(x>b[0]-.15&&x<b[3]+.15&&z>b[1]-.15&&z<b[4]+.15)height=Math.max(height,b[5]+.25);}
    if(this.chunkGrid){
      const data=this.city.H;
      for(const i of this.buildingCandidates(x,z)){
        const k=i*8,dx=x-data[k],dz=z-data[k+1],c=Math.cos(data[k+4]),s=Math.sin(data[k+4]);if(data[k+2]>0&&data[k+3]>0&&Math.abs(c*dx-s*dz)<data[k+2]/2+.15&&Math.abs(s*dx+c*dz)<data[k+3]/2+.15)height=Math.max(height,data[k+6]+data[k+5]+.25);
      }
    }return height;
  }
  flightCeiling(x,z,radius,minimum,filled=false){
    let height=minimum;const seen=new Set(),touches=filled?diskTouchesBox:circleTouchesBox;
    for(let gx=Math.floor((x-radius-.2)/4);gx<=Math.floor((x+radius+.2)/4);gx++)for(let gz=Math.floor((z-radius-.2)/4);gz<=Math.floor((z+radius+.2)/4);gz++)for(const item of this.detailedGrid.get(gx+','+gz)||[]){if(seen.has(item))continue;seen.add(item);const b=item.bounds;if(touches(x,z,radius,b[0]-.15,b[1]-.15,b[3]+.15,b[4]+.15))height=Math.max(height,b[5]+.25);}
    if(this.chunkGrid){const data=this.city.H;for(let gx=Math.floor((x-radius)/50)-1;gx<=Math.floor((x+radius)/50)+1;gx++)for(let gz=Math.floor((z-radius)/50)-1;gz<=Math.floor((z+radius)/50)+1;gz++)for(const chunk of this.chunkGrid.get(gx+','+gz)||[])for(let i=chunk.offset;i<chunk.offset+chunk.count;i++){
      const k=i*8;if(data[k+2]<=0||data[k+3]<=0)continue;
      const dx=x-data[k],dz=z-data[k+1],c=Math.cos(data[k+4]),s=Math.sin(data[k+4]);if(touches(c*dx-s*dz,s*dx+c*dz,radius,-data[k+2]/2-.15,-data[k+3]/2-.15,data[k+2]/2+.15,data[k+3]/2+.15))height=Math.max(height,data[k+6]+data[k+5]+.25);
    }}
    for(const fraction of filled?[0,.25,.5,.75,1]:[1])for(let i=0;i<(fraction===0?1:64);i++){const a=i/64*Math.PI*2;height=Math.max(height,this.terrain.heightAt(x+Math.cos(a)*radius*fraction,z+Math.sin(a)*radius*fraction)+.25);}return height;
  }
  nearestOpen(x,z,radius=3){
    const isOpen=(px,pz)=>{const y=this.surfaceHeight(px,pz)+.15;return !this.blocked(px,pz,y)&&!this.blocked(px+.06,pz,y)&&!this.blocked(px-.06,pz,y)&&!this.blocked(px,pz+.06,y)&&!this.blocked(px,pz-.06,y);};
    for(let r=0;r<=radius;r+=.1){const steps=Math.max(1,Math.ceil(r*50));for(let i=0;i<steps;i++){const angle=i/steps*Math.PI*2,px=x+Math.cos(angle)*r,pz=z+Math.sin(angle)*r;if(isOpen(px,pz))return[px,pz];}}return null;
  }
  clearSegment(from,to,margin=.03){
    const distance=Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z),steps=Math.min(1000,Math.max(1,Math.ceil(distance/.04)));
    for(let i=0;i<=steps;i++){
      const t=i/steps,x=from.x+(to.x-from.x)*t,z=from.z+(to.z-from.z)*t,y=from.y+(to.y-from.y)*t;
      if(this.blocked(x,z,y)||this.blocked(x+margin,z,y)||this.blocked(x-margin,z,y)||this.blocked(x,z+margin,y)||this.blocked(x,z-margin,y))return false;
    }
    return true;
  }
}
// Upward-facing triangles of the meshes under a district's "ground_*" nodes, in world space, as surface
// triangles [x0,z0,y0, x1,z1,y1, x2,z2,y2]. Walls and kerb faces (steeper than ~60°) are left out.
const PAVED=/LaneBrick|PaveBrick|Sidewalk|Paving|DurbarPave|CutStone|Courtyard|Plaza|Floor/i;
export function groundTriangles(root,Vector3){
  const out=[],a=new Vector3(),b=new Vector3(),c=new Vector3();root.updateMatrixWorld(true);
  root.traverse(node=>{
    if(!node.isMesh||!node.geometry?.attributes?.position)return;
    let n=node,isGround=false;while(n&&n!==root){if(/^ground_/i.test(n.name||'')){isGround=true;break;}n=n.parent;}
    // paved plazas and lanes exported under buildings (Asan's brick square, raised courtyards): flat paving
    // pieces count as ground too, so people stand on them rather than in them
    if(!isGround&&[].concat(node.material).some(mm=>PAVED.test(mm?.name||''))){
      if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();
      const bb=node.geometry.boundingBox,sy=node.matrixWorld.elements[5];
      isGround=(bb.max.y-bb.min.y)*Math.abs(sy||1)<.12;
    }
    if(!isGround)return;
    const pos=node.geometry.attributes.position,idx=node.geometry.index,count=idx?idx.count:pos.count,m=node.matrixWorld;
    for(let i=0;i+2<count;i+=3){
      const i0=idx?idx.getX(i):i,i1=idx?idx.getX(i+1):i+1,i2=idx?idx.getX(i+2):i+2;
      a.fromBufferAttribute(pos,i0).applyMatrix4(m);b.fromBufferAttribute(pos,i1).applyMatrix4(m);c.fromBufferAttribute(pos,i2).applyMatrix4(m);
      const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=c.x-a.x,vy=c.y-a.y,vz=c.z-a.z,nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,len=Math.hypot(nx,ny,nz);
      if(!len||Math.abs(ny)/len<.5)continue;
      out.push([a.x,a.z,a.y,b.x,b.z,b.y,c.x,c.z,c.y]);
    }
  });
  return out;
}

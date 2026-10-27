function cellKey(x,z){return x>=-1048576&&x<1048576&&z>=-1048576&&z<1048576?(x+1048576)*2097152+z+1048576:x+','+z;}
// Local body clearance for displayed people, separate from their route goals.
// Positions and radii use world units; 0.025 u is a 30 cm body radius.
function segmentDistance2(px,pz,ax,az,bx,bz){
  const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz;
  const t=l?Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/l)):0;
  return (px-ax-t*dx)**2+(pz-az-t*dz)**2;
}
export class PedestrianSpacing{
  constructor(radius=.025){this.radius=radius;this.cell=.25;this.grid=new Map();this.entries=new Map();this.frame=0;this.metrics={checked:0,yielded:0,adjusted:0};}
  key(x,z){return cellKey(Math.floor(x/this.cell),Math.floor(z/this.cell));}
  insert(person,x,z,stationary=false,y=0){
    const old=this.entries.get(person);if(old)this.grid.get(old.key)?.delete(old);
    const entry={person,x,y,z,stationary,key:this.key(x,z),order:this.entries.size};
    if(!this.grid.has(entry.key))this.grid.set(entry.key,new Set());
    this.grid.get(entry.key).add(entry);this.entries.set(person,entry);return entry;
  }
  begin(people,count,groups=[]){
    this.grid.clear();this.entries.clear();this.frame++;
    this.metrics={checked:0,yielded:0,adjusted:0};
    for(let i=0;i<Math.min(people.length,Math.max(0,count));i++){const p=people[i],at=p.show;if(at)this.insert(p,at.x,at.z,false,at.y??0);}
    for(const group of groups)if(group.visible)for(const p of group.items){const at=p.at||p.pos;if(at)this.insert(p,at.x,at.z,true,at.y??0);}
  }
  neighbors(x,z){
    const found=[],cx=Math.floor(x/this.cell),cz=Math.floor(z/this.cell);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const entry of this.grid.get(cellKey(cx+dx,cz+dz))||[])found.push(entry);
    return found;
  }
  move(entry,x,z){
    const key=this.key(x,z);if(key!==entry.key){this.grid.get(entry.key)?.delete(entry);if(!this.grid.has(key))this.grid.set(key,new Set());this.grid.get(key).add(entry);entry.key=key;}
    entry.x=x;entry.z=z;
  }
  resolve(person,x,z,maxStep,clear){
    this.metrics.checked++;
    let entry=this.entries.get(person);
    const radius=this.radius,diameter=radius*2,near=this.neighbors(entry?.x??x,entry?.z??z);
    const fromX=entry?.x??x,fromZ=entry?.z??z,fromY=person.show?.y??person.pos?.y??entry?.y??0;
    let dx=x-fromX,dz=z-fromZ,len=Math.hypot(dx,dz);
    if(entry&&len>maxStep&&len>0){dx*=maxStep/len;dz*=maxStep/len;len=maxStep;}
    const safe=(nx,nz)=>{
      if(!clear(fromX,fromZ,nx,nz,radius))return false;
      for(const other of near){
        if(other.person===person||Math.abs(other.y-fromY)>.16)continue;
        const start=(other.x-fromX)**2+(other.z-fromZ)**2;
        const end=(other.x-nx)**2+(other.z-nz)**2;
        const minimum=segmentDistance2(other.x,other.z,fromX,fromZ,nx,nz);
        // A pre-existing overlap may escape, but cannot deepen or pass through.
        if(start<diameter*diameter-1e-10){if(end<=start+1e-10||minimum<start-1e-10)return false;}
        else if(minimum<diameter*diameter-1e-10)return false;
      }
      return true;
    };
    let nx=fromX+dx,nz=fromZ+dz,avoidance=false;
    if(!safe(nx,nz)){
      avoidance=true;let accepted=false;
      if(entry&&len>1e-8){
        // Consistent right-hand sidesteps prevent two walkers mirroring forever.
        for(const angle of [-Math.PI/4,-Math.PI/2,Math.PI/4,Math.PI/2]){
          const c=Math.cos(angle),s=Math.sin(angle),tx=fromX+dx*c-dz*s,tz=fromZ+dx*s+dz*c;
          if(safe(tx,tz)){nx=tx;nz=tz;accepted=true;this.metrics.adjusted++;break;}
        }
      }
      if(!accepted){
        if(!entry)return null;
        nx=fromX;nz=fromZ;this.metrics.yielded++;
      }
    }
    const travelled=Math.hypot(nx-fromX,nz-fromZ);
    if(entry){this.move(entry,nx,nz);entry.y=fromY;}else entry=this.insert(person,nx,nz,false,fromY);
    const result=person.spacingResult||=( {} );
    Object.assign(result,{x:nx,z:nz,dx:nx-fromX,dz:nz-fromZ,travelled,avoidance});return result;
  }
}

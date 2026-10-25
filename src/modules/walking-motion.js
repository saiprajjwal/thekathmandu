export function resolveWalk(world,from,to,{eyeHeight=.15,maxStep=.045,maxDrop=.07,radius=.025}={}){
  const dx=to.x-from.x,dz=to.z-from.z,steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.018));
  let x=from.x,z=from.z,feet=from.y-eyeHeight,blocked=false;
  const move=(nx,nz)=>{
    const floor=world.walkHeight?world.walkHeight(nx,nz,feet+maxStep):world.surfaceHeight(nx,nz,feet+maxStep);
    if(!Number.isFinite(floor)||floor-feet>maxStep+1e-6||feet-floor>maxDrop+1e-6)return false;
    const a={x,y:feet+eyeHeight,z},b={x:nx,y:floor+eyeHeight,z:nz};
    if(!(world.walkClearSegment?world.walkClearSegment(a,b,radius,eyeHeight):world.clearSegment(a,b,radius)))return false;
    x=nx;z=nz;feet=floor;return true;
  };
  for(let i=0;i<steps;i++)if(!move(x+dx/steps,z+dz/steps)){
    blocked=true;
    // Slide beside a wall without stepping diagonally through its corner.
    if(Math.abs(dx)>=Math.abs(dz)){if(!move(x+dx/steps,z))move(x,z+dz/steps);}
    else if(!move(x,z+dz/steps))move(x+dx/steps,z);
  }
  return{x,y:feet+eyeHeight,z,blocked};
}

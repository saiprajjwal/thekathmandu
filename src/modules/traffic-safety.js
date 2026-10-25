export function vehicleSize(model){
  if(/sajha|bus/i.test(model))return {length:.85,width:.21,minRoad:3};
  if(/micro/i.test(model))return {length:.46,width:.17,minRoad:2};
  if(/Bike/i.test(model))return {length:.17,width:.065,minRoad:1};
  if(/tempo/i.test(model))return {length:.25,width:.12,minRoad:2};
  return {length:.36,width:.15,minRoad:2};
}
export function endpointClose(a,b,tolerance=.055){return Math.hypot(a.x-b.x,a.z-b.z)<=tolerance;}
export function roadOverlapsRect(points,rect){
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];let lo=0,hi=1;
    for(const [v,d,min,max] of [[a[0],b[0]-a[0],rect.minX,rect.maxX],[a[1],b[1]-a[1],rect.minZ,rect.maxZ]]){
      if(Math.abs(d)<1e-10){if(v<min||v>max){lo=2;break;}}
      else {const t1=(min-v)/d,t2=(max-v)/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));}
    }
    if(lo<=hi)return true;
  }
  return false;
}
export function footprintClear(masks,x,z,dx,dz,size,y){
  if(!masks)return true;
  // Do not draw traffic in areas whose obstacle data has not loaded yet.
  if(typeof masks.hasCoverage==='function'){if(!masks.hasCoverage(x,z))return false;}
  else if(Array.isArray(masks.masks)&&!masks.masks.some(m=>x>=m.x0&&x<m.x1&&z>=m.z0&&z<m.z1))return false;
  const length=Math.hypot(dx,dz)||1;dx/=length;dz/=length;
  const rows=Math.max(2,Math.ceil(size.length/.055)),cols=Math.max(2,Math.ceil(size.width/.055));
  for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
    const along=row/rows-.5,across=col/cols-.5;
    if(masks.blocked(x+dx*size.length*along-dz*size.width*across,z+dz*size.length*along+dx*size.width*across,y))return false;
  }
  return true;
}
export function sweptClear(masks,from,to,size,maxDistance=Infinity){
  const dx=to.x-from.x,dz=to.z-from.z,d=Math.hypot(dx,dz);
  if(!Number.isFinite(d)||d>maxDistance)return false;
  const steps=Math.max(1,Math.ceil(d/.035));
  for(let i=0;i<=steps;i++)if(!footprintClear(masks,from.x+dx*i/steps,from.z+dz*i/steps,dx||1,dz,size,to.y))return false;
  return true;
}

export function installTrafficSafety(Type,Vector3){
  const proto=Type.prototype,originalRebuild=proto.rebuild;
  proto.rebuild=function(){originalRebuild.call(this);for(const vehicle of this.vehicles){vehicle.size=vehicleSize(vehicle.model);vehicle.speed*=.65;vehicle.lastSafe=null;vehicle.blockedFor=0;} };
  // Join only real shared endpoints. The old rounded 0.6-unit buckets joined unrelated roads.
  proto.connect=function(){
    for(const lane of this.lanes){lane.next=[[],[]];for(const atEnd of [0,1]){
      const end=lane.p[atEnd===0?lane.p.length-1:0];
      for(const other of this.lanes){if(other===lane)continue;
        if(endpointClose(end,other.p[0]))lane.next[atEnd].push({l:other,dir:1});
        if(!other.oneway&&endpointClose(end,other.p[other.p.length-1]))lane.next[atEnd].push({l:other,dir:-1});
      }
    }}
  };
  proto.hop=function(vehicle){
    const forward=vehicle.s>vehicle.lane.len,size=vehicle.size||vehicleSize(vehicle.model);
    const options=vehicle.lane.next[forward?0:1].filter(next=>next.l.w>=size.minRoad);
    if(options.length){const next=options[Math.random()*options.length|0];vehicle.lane=next.l;vehicle.dir=next.dir;vehicle.s=next.dir>0?.001:Math.max(0,next.l.len-.001);}
    else {vehicle.s=Math.max(0,Math.min(vehicle.s,vehicle.lane.len));vehicle.ended=true;}
  };
  proto.update=function(delta){
    if(!this.vehicles.length)return;
    const dt=Math.min(Math.max(delta,0),.05),active=Math.round(this.vehicles.length*this.density);let headCount=0;
    const proposed=new Vector3(),direction=new Vector3(),previous=new Vector3();
    for(let index=0;index<this.vehicles.length;index++){
      const v=this.vehicles[index],size=v.size||(v.size=vehicleSize(v.model));
      if(index>=active||v.lane.w<size.minRoad||v.ended){this.hide(v);continue;}
      const oldS=v.s,oldLane=v.lane,oldDir=v.dir;
      v.s+=v.speed*v.dir*dt;
      if(v.s>v.lane.len||v.s<0)this.hop(v);
      if(v.ended){this.hide(v);continue;}
      v.lane.sample(Math.max(0,Math.min(v.s,v.lane.len)),proposed,direction);
      if(v.dir<0)direction.negate();
      this.side.crossVectors(direction,this.up).normalize();
      const offset=v.lane.oneway?0:Math.min(v.lane.off??(.06+v.lane.w*.025),.16);
      proposed.addScaledVector(this.side,offset);
      if(!footprintClear(this.masks,proposed.x,proposed.z,direction.x,direction.z,size)){
        // Center the vehicle on its mapped road if the lateral lane offset enters a wall.
        proposed.addScaledVector(this.side,-offset);
      }
      previous.copy(v.lastSafe||proposed);
      const clear=footprintClear(this.masks,proposed.x,proposed.z,direction.x,direction.z,size)&&sweptClear(this.masks,previous,proposed,size);
      if(!clear){v.s=oldS;v.lane=oldLane;v.dir=oldDir;v.blockedFor+=dt;if(!v.lastSafe||v.blockedFor>2){this.hide(v);continue;}proposed.copy(v.lastSafe);}
      else {v.blockedFor=0;v.lastSafe=proposed.clone();}
      proposed.y=Math.max(this.terrain.heightAt(proposed.x,proposed.z),0)+.035;
      if(v.yaw===undefined)v.yaw=Math.atan2(-direction.z,direction.x);
      const target=Math.atan2(-direction.z,direction.x),turn=Math.atan2(Math.sin(target-v.yaw),Math.cos(target-v.yaw));
      v.yaw+=Math.max(-dt*2.5,Math.min(dt*2.5,turn));
      if(!footprintClear(this.masks,proposed.x,proposed.z,Math.cos(v.yaw),-Math.sin(v.yaw),size)){this.hide(v);continue;}
      this.q.setFromAxisAngle(this.up,v.yaw);this.m.compose(proposed,this.q,this.s);
      for(const mesh of v.insts){mesh.setMatrixAt(v.idx,this._tmp.multiplyMatrices(this.m,mesh.userData.local));mesh.instanceMatrix.needsUpdate=true;}
      this.headPos[headCount*3]=proposed.x+direction.x*size.length*.45;this.headPos[headCount*3+1]=proposed.y+.08;this.headPos[headCount*3+2]=proposed.z+direction.z*size.length*.45;headCount++;
    }
    this.headGeo.attributes.position.needsUpdate=true;this.headGeo.setDrawRange(0,headCount);
  };
}

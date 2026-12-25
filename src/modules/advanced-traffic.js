import {installTrafficSafety as installBase,vehicleSize,endpointClose,roadOverlapsRect,footprintClear,sweptClear} from './traffic-safety.js';
export {vehicleSize,endpointClose,roadOverlapsRect,footprintClear,sweptClear};
export function boxesOverlap(a,b,gap=.025){
  for(const yaw of [a.yaw,b.yaw])for(const axis of [[Math.cos(yaw),-Math.sin(yaw)],[Math.sin(yaw),Math.cos(yaw)]]){
    const [x,z]=axis,extent=v=>Math.abs(x*Math.cos(v.yaw)-z*Math.sin(v.yaw))*v.size.length*.5+Math.abs(x*Math.sin(v.yaw)+z*Math.cos(v.yaw))*v.size.width*.5;
    if(Math.abs((a.x-b.x)*x+(a.z-b.z)*z)>extent(a)+extent(b)+gap)return false;
  }return true;
}
export function installTrafficSafety(Type,Vector3,Box3){
  const proto=Type.prototype;installBase(Type,Vector3);const baseRebuild=proto.rebuild;
  proto.rebuild=function(){
    baseRebuild.call(this);this.clock=0;this.reservations=new Map();this.metrics={active:0,waiting:0,recycled:0,blocked:0};this.measuredSizes={};
    for(const v of this.vehicles){
      let size=this.measuredSizes[v.model];
      if(!size){size={...vehicleSize(v.model)};if(Box3){const box=new Box3();for(const part of this.models[v.model]||[]){part.geo.computeBoundingBox();box.union(part.geo.boundingBox.clone().applyMatrix4(part.local));}if(!box.isEmpty()){size.length=Math.max(.08,box.max.x-box.min.x);size.width=Math.max(.04,box.max.z-box.min.z);}}this.measuredSizes[v.model]=size;}
      v.size=size;v.lastSafe=new Vector3();v.hasSafe=false;v.blockedFor=0;v.ended=false;
      if(v.lane.w<size.minRoad){const legal=this.lanes.filter(l=>l.w>=size.minRoad);if(legal.length){v.lane=legal[Math.random()*legal.length|0];v.s=Math.random()*v.lane.len;}else v.disabled=true;}
    }
    this.scratch={proposed:new Vector3(),direction:new Vector3(),previous:new Vector3()};
  };
  proto.connect=function(){
    const starts=new Map(),cell=.04;
    const put=(p,item)=>{const k=Math.floor(p.x/cell)+','+Math.floor(p.z/cell)+','+(item.l.layer||0);if(!starts.has(k))starts.set(k,[]);starts.get(k).push(item);};
    for(const l of this.lanes){put(l.p[0],{l,dir:1});if(!l.oneway)put(l.p[l.p.length-1],{l,dir:-1});}
    for(const lane of this.lanes){lane.next=[[],[]];for(const endIndex of [0,1]){
      const end=lane.p[endIndex===0?lane.p.length-1:0],x=Math.floor(end.x/cell),z=Math.floor(end.z/cell);
      for(let gx=x-1;gx<=x+1;gx++)for(let gz=z-1;gz<=z+1;gz++)for(const n of starts.get(gx+','+gz+','+(lane.layer||0))||[]){const point=n.l.p[n.dir>0?0:n.l.p.length-1];if(n.l!==lane&&endpointClose(end,point,.035)&&Math.abs(end.y-point.y)<.10)lane.next[endIndex].push(n);}
    }}
  };
  proto.recycle=function(v){
    if(!this.focus||!v.hasSafe||v.lastSafe.distanceTo(this.focus)<18)return false;
    const legal=this.lanes.filter(l=>l.w>=v.size.minRoad&&Math.hypot(l.p[0].x-this.focus.x,l.p[0].z-this.focus.z)>20);
    if(!legal.length)return false;
    v.lane=legal[Math.random()*legal.length|0];v.dir=v.lane.oneway||Math.random()<.5?1:-1;v.s=Math.random()*v.lane.len;v.ended=false;v.hasSafe=false;v.blockedFor=0;v.yaw=undefined;this.metrics.recycled++;return true;
  };
  // At street level the street you are on should be busy: vehicles far from the viewer are moved onto lanes
  // 5-14 units (60-170 m) away, out of the immediate view, a few per second.
  proto.recycleNear=function(v){
    const view=this.viewer;if(!view)return false;
    const near=this.lanes.filter(l=>{if(l.w<v.size.minRoad)return false;const m=l.p[l.p.length>>1];const d=Math.hypot(m.x-view.x,m.z-view.z);return d>5&&d<14;});
    if(!near.length)return false;
    v.lane=near[Math.random()*near.length|0];v.dir=v.lane.oneway||Math.random()<.5?1:-1;v.s=Math.random()*v.lane.len;v.ended=false;v.hasSafe=false;v.blockedFor=0;v.yaw=undefined;v.farHidden=false;this.metrics.recycled++;return true;
  };
  proto.update=function(delta){
    if(!this.vehicles.length)return;this.scratch||={proposed:new Vector3(),direction:new Vector3(),previous:new Vector3()};this.metrics||={recycled:0};this.reservations||=new Map();
    this.tick=(this.tick||0)+1;const dt=Math.min(Math.max(delta,0),.05),active=Math.round(this.vehicles.length*this.density);this.clock=(this.clock||0)+dt;let headCount=0;
    this.metrics.active=0;this.metrics.waiting=0;this.metrics.blocked=0;
    const {proposed,direction,previous}=this.scratch,occupancy=new Map(),cell=1.5;let beamCount=0;
    for(const [i,v] of this.vehicles.entries())if(i<active&&v.hasSafe&&!v.disabled){const k=Math.floor(v.lastSafe.x/cell)+','+Math.floor(v.lastSafe.z/cell);if(!occupancy.has(k))occupancy.set(k,[]);occupancy.get(k).push(v);}
    for(const [k,r]of this.reservations)if(r.until<this.clock)this.reservations.delete(k);
    for(let index=0;index<this.vehicles.length;index++){
      const v=this.vehicles[index],size=v.size||(v.size=vehicleSize(v.model));
      if(index>=active||v.disabled||v.lane.w<size.minRoad){this.hide(v);continue;}
      if((v.ended||v.blockedFor>12)&&this.recycle(v)){this.hide(v);continue;}
      if(this.streetLevel&&v.hasSafe&&this.viewer&&Math.abs(v.lastSafe.x-this.viewer.x)+Math.abs(v.lastSafe.z-this.viewer.z)>30&&Math.random()<dt*.6&&this.recycleNear(v)){this.hide(v);continue;}
      // Distance from the camera: beyond ~1.7 km cars are hidden and frozen; beyond ~600 m they move every
      // fourth frame with the time they missed. Close cars update every frame.
      let vdt=dt;const view=this.viewer;
      if(view&&v.hasSafe){
        const dx=v.lastSafe.x-view.x,dy=v.lastSafe.y-view.y,dz=v.lastSafe.z-view.z,d2=dx*dx+dy*dy+dz*dz;
        if(d2>140*140){if(!v.farHidden){this.hide(v);v.farHidden=true;}v.acc=0;continue;}
        if(v.farHidden){v.farHidden=false;}
        else if(d2>50*50){v.acc=(v.acc||0)+dt;if(((index+this.tick)&3)!==0){
          this.headPos[headCount*3]=v.lastSafe.x+Math.cos(v.yaw||0)*size.length*.45;this.headPos[headCount*3+1]=v.lastSafe.y+.08;this.headPos[headCount*3+2]=v.lastSafe.z-Math.sin(v.yaw||0)*size.length*.45;headCount++;continue;}
          vdt=v.acc;v.acc=0;}
      }
      const oldS=v.s,oldLane=v.lane,oldDir=v.dir;let speed=v.ended?0:v.speed;
      if((v.dir>0?v.lane.len-v.s:v.s)<size.length+.12){
        const end=v.lane.p[v.dir>0?v.lane.p.length-1:0],k=Math.round(end.x/.035)+','+Math.round(end.z/.035)+','+(v.lane.layer||0),reservation=this.reservations.get(k);
        if(reservation&&reservation.vehicle!==v)speed=0;else this.reservations.set(k,{vehicle:v,until:this.clock+Math.max(1,(size.length+.25)/Math.max(.1,v.speed))});speed=Math.min(speed,.20);
      }
      v.s+=speed*v.dir*vdt;if(v.s>v.lane.len||v.s<0)this.hop(v);
      v.lane.sample(Math.max(0,Math.min(v.s,v.lane.len)),proposed,direction);if(v.dir<0)direction.negate();this.side.crossVectors(direction,this.up).normalize();
      const roadOffset=v.lane.widthMetres?Math.max(0,(v.lane.widthMetres/12-size.width)*.5-.02):.18;
      const offset=v.lane.oneway?0:Math.min(v.lane.off??(.065+v.lane.w*.025),roadOffset);proposed.addScaledVector(this.side,offset);{const ground=this.terrain.heightAt(proposed.x,proposed.z),surface=this.surfaceHeight?this.surfaceHeight(proposed.x,proposed.z):ground;proposed.y=surface>ground+.003?surface+.001:Math.max(ground,0)+.016;}
      const mask=this.masks;let checkedX,checkedZ,checkedY,checkedResult;
      const clearAt=()=>{if(proposed.x===checkedX&&proposed.z===checkedZ&&proposed.y===checkedY)return checkedResult;checkedX=proposed.x;checkedZ=proposed.z;checkedY=proposed.y;return checkedResult=footprintClear(mask,checkedX,checkedZ,direction.x,direction.z,size,checkedY);};
      if(!clearAt())proposed.addScaledVector(this.side,-offset);previous.copy(v.hasSafe?v.lastSafe:proposed);
      const target=Math.atan2(-direction.z,direction.x);if(v.yaw===undefined)v.yaw=target;
      const turn=Math.atan2(Math.sin(target-v.yaw),Math.cos(target-v.yaw)),yaw=v.yaw+Math.max(-vdt*2.5,Math.min(vdt*2.5,turn));
      let clear=clearAt()&&sweptClear(mask,previous,proposed,size,.5+Math.abs(speed*vdt))&&footprintClear(mask,proposed.x,proposed.z,Math.cos(yaw),-Math.sin(yaw),size,proposed.y);
      if(clear){const gx=Math.floor(proposed.x/cell),gz=Math.floor(proposed.z/cell),body={x:proposed.x,z:proposed.z,yaw,size};
        for(let x=gx-2;x<=gx+2&&clear;x++)for(let z=gz-2;z<=gz+2&&clear;z++)for(const other of occupancy.get(x+','+z)||[]){if(other!==v&&Math.abs(other.lastSafe.y-proposed.y)<.15&&boxesOverlap(body,{x:other.lastSafe.x,z:other.lastSafe.z,yaw:other.yaw||0,size:other.size})){clear=false;break;}}
      }
      if(!clear){v.s=oldS;v.lane=oldLane;v.dir=oldDir;v.blockedFor+=vdt;this.metrics.blocked++;if(!v.hasSafe){this.hide(v);continue;}proposed.copy(v.lastSafe);this.metrics.waiting++;}
      else{
        const wasSafe=v.hasSafe,oldKey=Math.floor(v.lastSafe.x/cell)+','+Math.floor(v.lastSafe.z/cell),newKey=Math.floor(proposed.x/cell)+','+Math.floor(proposed.z/cell);
        if(!wasSafe||oldKey!==newKey){if(wasSafe){const bucket=occupancy.get(oldKey);if(bucket){const at=bucket.indexOf(v);if(at>=0)bucket.splice(at,1);}}if(!occupancy.has(newKey))occupancy.set(newKey,[]);occupancy.get(newKey).push(v);}
        v.blockedFor=0;v.lastSafe.copy(proposed);v.hasSafe=true;v.yaw=yaw;this.metrics.active++;
      }
      this.q.setFromAxisAngle(this.up,v.yaw);
      // vehicle models are true to size; seen from far above they are drawn up to 1.8x so traffic still reads
      if(view){const d=Math.hypot(proposed.x-view.x,proposed.y-view.y,proposed.z-view.z),t=Math.min(1,Math.max(0,(d-8)/52));this.s.setScalar(1+.8*t*t*(3-2*t));}
      this.m.compose(proposed,this.q,this.s);
      for(const mesh of v.insts){mesh.setMatrixAt(v.idx,this._tmp.multiplyMatrices(this.m,mesh.userData.local));mesh.instanceMatrix.needsUpdate=true;}
      this.headPos[headCount*3]=proposed.x+Math.cos(v.yaw)*size.length*.45;this.headPos[headCount*3+1]=proposed.y+.08;this.headPos[headCount*3+2]=proposed.z-Math.sin(v.yaw)*size.length*.45;headCount++;
      // headlight beam on the road ahead, for vehicles near the camera
      if(this.beams&&view&&beamCount<this.beams.instanceMatrix.count&&Math.abs(proposed.x-view.x)<22&&Math.abs(proposed.z-view.z)<22){const bike=/Bike/.test(v.model);this.scratch.beamPos=this.scratch.beamPos||proposed.clone();const bp=this.scratch.beamPos.set(proposed.x+Math.cos(v.yaw)*size.length*.5,proposed.y+.002,proposed.z-Math.sin(v.yaw)*size.length*.5);this.scratch.beamScale=this.scratch.beamScale||proposed.clone();const bs=this.scratch.beamScale.set(bike?.32:.5,1,bike?.12:.2);this.beams.setMatrixAt(beamCount++,this._tmp.compose(bp,this.q,bs));}
    }
    if(this.beams){this.beams.count=beamCount;this.beams.instanceMatrix.needsUpdate=true;}
    this.headGeo.attributes.position.needsUpdate=true;this.headGeo.setDrawRange(0,headCount);
  };
}

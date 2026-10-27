import {ArchitectureBatch} from './architecture-batch.js';
import {mappedPoints,segmentsOf,nearestSegment,roadWidth,motorRoad} from './district-layout.js';
export function newStreetRoads(data){return data.roads.filter(motorRoad).map(f=>{const t=f.tags,width=roadWidth(t),p=mappedPoints(f.points);if(t.oneway==='-1')p.reverse();return {name:t['name:en']||t.name||'',osmId:f.osmId,highway:t.highway,access:t.access,motor_vehicle:t.motor_vehicle,widthMetres:width,w:width>=7?3:width>=4.8?2:1,oneway:['yes','1','-1'].includes(t.oneway),pts:p.map(p=>[p.x,-p.z]),layer:0};});}
export function createDistrictStreets(T,data,app){
 const batch=new ArchitectureBatch(T,'Mapped district footways, crossings and street furniture'),paving=batch.material('paving',0xa6a39b),curb=batch.material('curbs',0xc5bdae),paint=batch.material('crossing paint',0xd9d8cc),metal=batch.material('street metal',0x364744,.62,.5),warm=batch.material('lamps',0xefcf91,.4),segments=segmentsOf(data.roads.filter(motorRoad));let sidewalks=0,lights=0;
 const floor=(x,z)=>app.collision.surfaceHeight(x,z,app.terrain.heightAt(x,z)+.2);const clear=(x,z)=>!app.collision.blocked(x,z,floor(x,z)+.1);
 function strip(a,b,width,mat,offset=0){const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);if(length<.05)return;const nx=dz/length,nz=-dx/length,n=Math.ceil(length/.45);for(let i=0;i<n;i++){const t=(i+.5)/n,x=a.x+dx*t+nx*offset,z=a.z+dz*t+nz*offset;if(!clear(x,z))continue;batch.box(mat,x,floor(x,z)+.0015,z,width,.002,length/n+.003,Math.atan2(dx,dz));sidewalks++;}}
 for(const f of data.walks){if(f.tags.access==='private'||f.tags.highway==='living_street')continue;const p=mappedPoints(f.points);for(let i=1;i<p.length;i++)strip(p[i-1],p[i],.10,paving);}
 for(const segment of segments){const {a,b,feature}=segment,t=feature.tags,width=roadWidth(t)/12,len=Math.hypot(b.x-a.x,b.z-a.z),nx=(b.z-a.z)/len,nz=-(b.x-a.x)/len;const sidewalk=t.sidewalk||'';for(const side of [-1,1]){if(sidewalk==='both'||sidewalk==='yes'||sidewalk===(side===1?'right':'left'))strip(a,b,.095,curb,side*(width/2+.045));}if(t.lit==='yes'&&len>.9)for(let i=0,n=Math.ceil(len/2.8);i<n&&lights<100;i++){const u=(i+.5)/n,x=a.x+(b.x-a.x)*u+nx*(width/2+.11),z=a.z+(b.z-a.z)*u+nz*(width/2+.11);if(!clear(x,z))continue;const y=app.terrain.heightAt(x,z);batch.column(metal,x,y+.24,z,.008,.48);batch.box(warm,x-nx*.04,y+.49,z-nz*.04,.10,.012,.035,Math.atan2(nx,nz));lights++;}}
 for(const f of data.crossings){const p=mappedPoints([f.point])[0],near=nearestSegment(p,segments,.5);if(!near)continue;const width=roadWidth(near.feature.tags)/12,y=floor(near.x,near.z)+.0012;for(let i=-3;i<=3;i++){const x=near.x+near.dx*i*.047,z=near.z+near.dz*i*.047;if(clear(x,z))batch.box(paint,x,y,z,width*.85,.0002,.025,Math.atan2(near.dx,near.dz));}}
 for(const stop of data.busStops){const p=mappedPoints([stop.point])[0];if(!clear(p.x,p.z))continue;const y=app.terrain.heightAt(p.x,p.z);batch.column(metal,p.x,y+.13,p.z,.005,.26);batch.box(metal,p.x,y+.26,p.z,.075,.075,.009);}
 warm.emissive.setHex(0xffc274);warm.emissiveIntensity=0;batch.finish();batch.group.userData.lampMaterial=warm;batch.group.userData.summary={sidewalkPieces:sidewalks,crossings:data.crossings.length,busStops:data.busStops.length,lights};return batch.group;
}
// Preserve collision-aware traffic. Add only mapped road segments not already covered.
export function installDistrictTraffic(T,data,app){
 const traffic=app.traffic,roads=newStreetRoads(data),walkSegments=segmentsOf(data.walks.filter(f=>['pedestrian','footway'].includes(f.tags.highway))),original=traffic.addStreets.bind(traffic);let added=0,restricted=0;
 function sanitize(){const before=traffic.lanes.length;traffic.lanes=traffic.lanes.filter(l=>{const a=l.p[0],b=l.p.at(-1),length=Math.hypot(b.x-a.x,b.z-a.z),p={x:(a.x+b.x)/2,z:(a.z+b.z)/2},near=nearestSegment(p,walkSegments,.055);return !near||!length||Math.abs((b.x-a.x)/length*near.dx+(b.z-a.z)/length*near.dz)<.97;});restricted+=before-traffic.lanes.length;if(before!==traffic.lanes.length){traffic.connect();traffic.rebuild();}}
 const existing=()=>traffic.lanes.flatMap(l=>l.p.slice(1).map((b,i)=>({a:l.p[i],b})));
 // Later zone loads pass through the same geometric deduplication as the new districts.
 traffic.addStreets=function(data){const roads=uncoveredStreetSegments(data.roads,existing());if(!roads.length)return 0;const result=original({...data,roads});sanitize();return result;};sanitize();
 added=traffic.addStreets({roads});return {addedLanes:added,get restrictedLanes(){return restricted;}};
}
export function uncoveredStreetSegments(roads,segments){
 const result=[];
 for(const road of roads)for(let i=1;i<road.pts.length;i++){
  const a={x:road.pts[i-1][0],z:-road.pts[i-1][1]},b={x:road.pts[i][0],z:-road.pts[i][1]},length=Math.hypot(b.x-a.x,b.z-a.z);if(length<.025)continue;
  const parallel=segments.filter(s=>{const l=Math.hypot(s.b.x-s.a.x,s.b.z-s.a.z);return l&&Math.abs((b.x-a.x)/length*(s.b.x-s.a.x)/l+(b.z-a.z)/length*(s.b.z-s.a.z)/l)>.97;}),mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2};
  if(nearestSegment(mid,parallel,.14)&&nearestSegment(a,parallel,.18)&&nearestSegment(b,parallel,.18))continue;
  result.push({...road,pts:[road.pts[i-1],road.pts[i]]});segments.push({a,b});
 }return result;
}

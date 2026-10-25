const EPS=1e-7;
export function segmentIntersection(a,b,c,d){
  const rx=b.x-a.x,rz=b.z-a.z,sx=d.x-c.x,sz=d.z-c.z,den=rx*sz-rz*sx;
  if(Math.abs(den)<EPS)return null;
  const t=((c.x-a.x)*sz-(c.z-a.z)*sx)/den,u=((c.x-a.x)*rz-(c.z-a.z)*rx)/den;
  if(t<-EPS||t>1+EPS||u<-EPS||u>1+EPS)return null;
  return{t:Math.max(0,Math.min(1,t)),u:Math.max(0,Math.min(1,u))};
}
export function buildRoadLanes(roads,terrain,Vector3){
  const segments=[],grid=new Map(),cell=4;
  roads.forEach((road,roadId)=>{
    if(['no','private'].includes(road.access)||road.motor_vehicle==='no'||['footway','pedestrian','steps','path'].includes(road.highway))return;
    for(let i=1;i<road.pts.length;i++){
      const pa=road.pts[i-1],pb=road.pts[i];const a=new Vector3(pa[0],Math.max(0,terrain.heightAt(pa[0],-pa[1]))+.035,-pa[1]),b=new Vector3(pb[0],Math.max(0,terrain.heightAt(pb[0],-pb[1]))+.035,-pb[1]);
      if(a.distanceTo(b)<.025)continue;
      const segment={a,b,road,roadId,cuts:[0,1]},id=segments.length;segments.push(segment);
      for(let x=Math.floor(Math.min(a.x,b.x)/cell);x<=Math.floor(Math.max(a.x,b.x)/cell);x++)for(let z=Math.floor(Math.min(a.z,b.z)/cell);z<=Math.floor(Math.max(a.z,b.z)/cell);z++){
        const key=x+','+z;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(id);
      }
    }
  });
  const seen=new Set();
  for(const ids of grid.values())for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
    const lo=Math.min(ids[i],ids[j]),hi=Math.max(ids[i],ids[j]),key=lo+':'+hi;if(seen.has(key))continue;seen.add(key);
    const a=segments[lo],b=segments[hi];if((a.road.layer||0)!==(b.road.layer||0))continue;
    const hit=segmentIntersection(a.a,a.b,b.a,b.b);if(hit){a.cuts.push(hit.t);b.cuts.push(hit.u);}
  }
  const lanes=[];
  for(const segment of segments){
    const cuts=[...new Set(segment.cuts.map(t=>Math.round(t*1e7)/1e7))].sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i++){
      const a=segment.a.clone().lerp(segment.b,cuts[i-1]),b=segment.a.clone().lerp(segment.b,cuts[i]);if(a.distanceTo(b)<.025)continue;
      lanes.push({points:[a,b],w:segment.road.w,oneway:segment.road.oneway===true,layer:segment.road.layer||0,name:segment.road.name||'',osmId:segment.road.osmId||null,widthMetres:segment.road.widthMetres||null,road:segment.roadId,bridge:segment.road.bridge||false});
    }
  }
  return lanes;
}

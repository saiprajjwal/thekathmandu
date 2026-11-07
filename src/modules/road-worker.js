// Off-main-thread road lanes. Splitting a district's streets at every crossing took 0.4-3 s on the main thread when a
// district arrived; here it runs in a worker. Heights are added back on the main thread (two terrain samples per lane).
import {buildRoadLanes} from './road-network.js';
class Point{
  constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}
  clone(){return new Point(this.x,this.y,this.z);}
  lerp(b,t){this.x+=(b.x-this.x)*t;this.y+=(b.y-this.y)*t;this.z+=(b.z-this.z)*t;return this;}
  distanceTo(b){return Math.hypot(this.x-b.x,this.y-b.y,this.z-b.z);}
}
const flat={heightAt:()=>0};
export function lanesFor(roads){
  return buildRoadLanes(roads,flat,Point).map(l=>({ax:l.points[0].x,az:l.points[0].z,bx:l.points[1].x,bz:l.points[1].z,w:l.w,oneway:l.oneway,layer:l.layer,name:l.name,osmId:l.osmId,widthMetres:l.widthMetres,bridge:l.bridge}));
}
if(typeof self!=='undefined'&&typeof window==='undefined'&&typeof self.postMessage==='function'){
  self.onmessage=event=>{
    const {id,roads}=event.data;
    try{self.postMessage({id,lanes:lanesFor(roads)});}catch(error){self.postMessage({id,error:String(error?.message||error)});}
  };
}

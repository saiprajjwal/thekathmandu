import {geographicToRenderer} from './world-units.js';
export const mappedPoints=points=>points.map(p=>geographicToRenderer(...p));
export function insideRing(x,z,ring){let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)hit=!hit;}return hit;}
export function insideFootprint(x,z,footprint){return insideRing(x,z,footprint.outer)&&!footprint.holes?.some(h=>insideRing(x,z,h));}
export function ringArea(r){return r.reduce((sum,a,i)=>{const b=r[(i+1)%r.length];return sum+a.x*b.z-b.x*a.z;},0)/2;}
export function mappedFootprint(feature){const outer=mappedPoints(feature.outer?.[0]||feature.points),holes=(feature.holes||[]).map(mappedPoints);if(ringArea(outer)<0)outer.reverse();for(const h of holes)if(ringArea(h)>0)h.reverse();return {outer,holes};}
export function footprintBounds(f){const xs=f.outer.map(p=>p.x),zs=f.outer.map(p=>p.z);return {minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)};}
export function roadWidth(tags){const explicit=Number.parseFloat(tags.width);return Number.isFinite(explicit)&&explicit>=2&&explicit<=30?explicit:({primary:12,primary_link:7,secondary:10,secondary_link:6,tertiary:7,tertiary_link:5,residential:4,unclassified:4}[tags.highway]||3);}
export function motorRoad(feature){const t=feature.tags;return !['no','private','official','permit'].includes(t.access)&&!['no','private'].includes(t.motor_vehicle)&&!['footway','pedestrian','steps','path'].includes(t.highway)&&t.bridge!=='yes'&&Number(t.layer||0)===0;}
export function nearestSegment(point,segments,maxDistance=Infinity){let best=null;for(const s of segments){const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,l2=dx*dx+dz*dz;if(!l2)continue;const t=Math.max(0,Math.min(1,((point.x-s.a.x)*dx+(point.z-s.a.z)*dz)/l2)),x=s.a.x+t*dx,z=s.a.z+t*dz,distance=Math.hypot(x-point.x,z-point.z);if(distance<maxDistance&&(!best||distance<best.distance))best={...s,x,z,distance,dx:dx/Math.sqrt(l2),dz:dz/Math.sqrt(l2)};}return best;}
export function segmentsOf(features){return features.flatMap(f=>{const p=mappedPoints(f.points);return p.slice(1).map((b,i)=>({a:p[i],b,feature:f}));});}
export function businessInBuilding(houses,index,businesses){const k=index*8,c=Math.cos(houses[k+4]),s=Math.sin(houses[k+4]);return businesses.filter(b=>{const p=b.position,dx=p.x-houses[k],dz=p.z-houses[k+1];return Math.abs(c*dx-s*dz)<houses[k+2]/2&&Math.abs(s*dx+c*dz)<houses[k+3]/2;});}

// Exact legacy model bounds from the read-only Blender inventory, in renderer coordinates.
export const legacyPalaceVolumes=[
 [106.5,-108,120.7,-103.4,.11,8.2],
 [100.85,-98.05,106.35,-93.35,.01,3.22],
 [100.35,-117.95,126.85,-117.48,.01,.95],
 [100.35,-95.93,126.85,-95.48,.01,.95],
 [126.37,-117.95,126.82,-95.45,.01,.95],
 [100.37,-117.95,100.82,-95.45,.01,.95]
];
export function legacyPalaceGround(x,z){return legacyPalaceVolumes.some(b=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]);}
export function legacyPalaceVolume(x,y,z){return legacyPalaceVolumes.some(b=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]&&y>b[4]&&y<b[5]);}
